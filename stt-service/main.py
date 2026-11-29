import io
import os
import re
import time
from math import gcd

import numpy as np
import soundfile as sf
from fastapi import FastAPI, File, Form, UploadFile
from faster_whisper import WhisperModel
from scipy.signal import resample_poly

MODEL_NAME = os.getenv("WHISPER_MODEL", "small")
DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
COMPUTE = os.getenv("WHISPER_COMPUTE", "int8")

_lang = os.getenv("WHISPER_LANGUAGE", "ar")
LANGUAGE = None if _lang == "auto" else _lang

# Prompt désactivé par défaut : il provoque des hallucinations et des phrases supprimées
_use_prompt = os.getenv("WHISPER_PROMPT", "0") == "1"
PROMPT_TEXT = "بونجور دكتور، l'IRM، rendez-vous، ميرسي"

# Seuils de qualité
MIN_RMS = float(os.getenv("STT_MIN_RMS", "0.003"))  # en dessous : silence, on ne transcrit pas
NO_SPEECH_MAX = float(os.getenv("STT_NO_SPEECH_MAX", "0.6"))
LOGPROB_WARN = float(os.getenv("STT_LOGPROB_WARN", "-1.0"))  # en dessous : segment douteux


def _norm(s: str) -> str:
    return re.sub(r"[\W_]+", "", s).lower()


def _is_repetition(text: str) -> bool:
    """Détecte les boucles typiques d'hallucination : 'شكرا شكرا شكرا شكرا'."""
    words = text.split()
    if len(words) < 6:
        return False
    return len(set(words)) / len(words) < 0.25


model = WhisperModel(MODEL_NAME, device=DEVICE, compute_type=COMPUTE)
app = FastAPI()


@app.get("/health")
def health():
    return {"ok": True, "model": MODEL_NAME, "language": _lang, "prompt": _use_prompt}


@app.post("/transcribe")
def transcribe(
    file: UploadFile = File(...),
    speaker: str = Form(""),
    language: str = Form(""),    # test : "ar", "auto" ou "fr" (vide = réglage du compose)
    use_prompt: str = Form(""),  # test : "1" ou "0" (vide = réglage du compose)
):
    raw = file.file.read()

    os.makedirs("debug", exist_ok=True)
    stamp = int(time.time() * 1000)
    with open(f"debug/{speaker}_{stamp}.wav", "wb") as f:
        f.write(raw)

    data, sample_rate = sf.read(io.BytesIO(raw), dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)

    if sample_rate != 16000:
        g = gcd(16000, sample_rate)
        data = resample_poly(data, 16000 // g, sample_rate // g).astype("float32")

    if data.size == 0:
        return {"text": "", "language": "", "probability": 0.0, "reason": "audio_vide"}

    # 1) On mesure le volume AVANT d'amplifier : un segment quasi muet est ignoré
    rms = float(np.sqrt(np.mean(data ** 2)))
    if rms < MIN_RMS:
        return {"text": "", "language": "", "probability": 0.0, "reason": f"trop_faible(rms={rms:.4f})"}

    # 2) On amplifie ensuite seulement (voix faible du patient), avec un gain limité
    peak = float(np.max(np.abs(data)))
    if peak > 0:
        gain = min(0.9 / peak, 8.0)
        data = (data * gain).astype("float32")

    lang = LANGUAGE if not language else (None if language == "auto" else language)
    with_prompt = _use_prompt if use_prompt == "" else use_prompt == "1"

    segments, info = model.transcribe(
        data,
        language=lang,
        initial_prompt=PROMPT_TEXT if with_prompt else None,
        vad_filter=True,
        vad_parameters={
            "min_silence_duration_ms": 500,
            "threshold": 0.45,
            "speech_pad_ms": 300,
        },
        beam_size=5,
        condition_on_previous_text=False,
        no_speech_threshold=NO_SPEECH_MAX,
        temperature=[0.0, 0.2, 0.4],
    )

    kept = []
    logprobs = []
    for s in segments:
        t = s.text.strip()
        if not t:
            continue
        # segment très probablement du bruit
        if s.no_speech_prob > NO_SPEECH_MAX and s.avg_logprob < LOGPROB_WARN:
            continue
        kept.append(t)
        logprobs.append(s.avg_logprob)

    text = " ".join(kept).strip()
    print(f"[STT] speaker={speaker} lang={info.language} brut={text!r}", flush=True)
    avg_logprob = float(np.mean(logprobs)) if logprobs else None

    if text and _is_repetition(text):
        return {"text": "", "language": info.language, "probability": 0.0, "reason": "repetition"}

    # Sécurité : si Whisper recrache son propre prompt, on jette le résultat
    if with_prompt and text:
        t = _norm(text)
        p = _norm(PROMPT_TEXT)
        if t and ((t in p and len(t) > 12) or p[:20] in t):
            return {"text": "", "language": info.language, "probability": 0.0, "reason": "echo_prompt"}

    return {
        "text": text,
        "language": info.language,
        "probability": float(info.language_probability),
        "avg_logprob": avg_logprob,
        "low_confidence": bool(avg_logprob is not None and avg_logprob < LOGPROB_WARN),
        "rms": rms,
    }