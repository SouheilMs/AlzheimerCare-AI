import json
import logging
import re
import requests
from django.conf import settings
from django.db import transaction

logger = logging.getLogger(__name__)

BLOCK_SIZE = 3  # petits blocs : moins d'inventions de la part du modèle

TRANSLATE_PROMPT = """Tu traduis en français des répliques d'une consultation médicale entre un médecin et un patient tunisien suivi pour des troubles de la mémoire.

Le texte vient d'une transcription automatique en derja tunisienne, mélangée de mots français écrits en lettres arabes. Il peut contenir des erreurs.

RÈGLES
1. Les verbes derja qui commencent par « ن » (ننسى, نقوم, نرقد, نخاف...) sont à la 1re personne du singulier : « je ». Jamais « nous », sauf si « نحن » ou « احنا » est dit.
2. Les mots français écrits en lettres arabes doivent être réécrits en français : ليرندفو = les rendez-vous ; ليغيم = l'IRM ; سكانار = scanner ; لانالیز = les analyses ; لوردونانس = l'ordonnance ; لاتانسيو = la tension ; لاسيكر = le sucre ; لو تريتمان = le traitement ; كومبريمي = comprimé ; لي كلي = les clés ; ميموار = mémoire ; ليزوبلي = les oublis ; لي دوز = la dose.
3. Les mots français écrits en lettres arabes sont réécrits en français : ميموار = mémoire ; بنتي = ma fille ; برشا = beaucoup ; لباس = ça va ; الحمد لله = Dieu merci ; الأبلكسيون = application ; على البكري = tôt ; نص ساعة = une demi-heure ; كل يوم = chaque jour ; شهر جاي = le mois prochain ; البارح = hier ; حاضر = d'accord ; نقوم = je me lève ; ما نقومش = je ne me lève pas ; معاش نقوم = je ne me lève plus.
4. Traduction simple et fidèle. N'invente rien, n'ajoute rien, ne résume pas.
5. Si une réplique est incompréhensible, écris [?].
6. Écris un français médical clair et soigné, comme dans un dossier patient. Le patient parle à la 1re personne (« je »), le médecin s'adresse à lui (« vous »).
7. Chaque ligne de sortie ne contient QUE ce qui est dans la ligne d'entrée correspondante. N'ajoute jamais de symptôme, de médicament, de conseil ni de phrase absente. Un mot inconnu ou un nom propre douteux : recopie-le tel quel ou écris [?].
8. FORMAT STRICT : chaque réplique d'entrée est numérotée « N| texte ». Tu réponds avec EXACTEMENT le même nombre de lignes, au format « N| traduction ». Une ligne par numéro, rien d'autre.

LEXIQUE DERJA
برشا = beaucoup ; شويّة = un peu ; لباس = ça va ; منيش لباس = je ne vais pas bien ; الحمد لله = Dieu merci ; نقوم = je me lève ; في الليل = la nuit ; ننسى = j'oublie ; نرقد = je dors ; ما نرقدش = je ne dors pas ; مفاتيح = clés ; دوا = médicament ; حبّة = comprimé ; بنتي = ma fille ; ولدي = mon fils ; مرتي = ma femme ; راجلي = mon mari ; نقلق = je m'inquiète ; نخاف = j'ai peur ; توا = maintenant ; البارح = hier ; وين = où ; علاش = pourquoi ; شنوة = quoi ; من شهرين = depuis deux mois ; من أسبوع = depuis une semaine ; راسي يوجعني = j'ai mal à la tête ; تعبان = fatigué ; نحب = je veux ; عندي = j'ai.

EXEMPLE
Entrée :
1| صباح الخير، شنوة جابك اليوم؟
2| عندي صداع من أسبوعين وننسى ليرندفو متاعي
Sortie :
1| Bonjour, qu'est-ce qui vous amène aujourd'hui ?
2| J'ai mal à la tête depuis deux semaines et j'oublie mes rendez-vous"""


SUMMARY_PROMPT = """Tu prépares la fiche de consultation d'un médecin.
La conversation est entre un médecin et un patient suivi pour des troubles de la mémoire. Le texte est une traduction automatique d'une conversation en derja tunisienne ; il peut contenir des erreurs et des [?].
Le motif ne doit jamais mentionner une maladie : écris seulement "Consultation de suivi".

Règles :
- N'invente rien : utilise uniquement ce qui est dit. Si une information n'est pas dite, laisse la liste vide.
- Écris en français, en phrases courtes et cliniques.
- Ne tire AUCUN diagnostic.
- "symptomes" : UNIQUEMENT ce que le patient décrit sur lui-même, à partir de la section "Paroles du patient uniquement". Si le patient ne décrit aucun symptôme (par exemple il dit seulement que ça va mieux), laisse la liste vide.
- "resultats_discutes" : examens ou résultats dont on parle. Vide si aucun.
- "actions_proposees" : ce que le médecin propose ou demande. Vide si aucune.
- "points_incertains" : passages douteux, [?], informations à confirmer.
- "mots_cles" : 3 à 8 mots qui apparaissent mot pour mot dans les lignes [patient] ou [doctor], jamais dans une ligne contenant [?]. N'invente aucun terme médical.
- N'écris aucune maladie, aucun organe ni aucun examen qui n'est pas écrit mot pour mot dans la transcription. Ne reformule pas une phrase en symptôme.

Réponds uniquement avec un JSON :
{"mots_cles": [], "motif": "", "symptomes": [], "resultats_discutes": [], "actions_proposees": [], "points_incertains": []}"""


def _ollama(messages, as_json=False, num_predict=None):
    options = {"temperature": 0, "num_ctx": 4096}
    if num_predict:
        options["num_predict"] = num_predict
    payload = {
        "model": settings.OLLAMA_MODEL,
        "stream": False,
        "keep_alive": "30m",  # garde le modèle en mémoire entre deux appels
        "options": options,
        "messages": messages,
    }
    if as_json:
        payload["format"] = "json"
    r = requests.post(f"{settings.OLLAMA_URL}/api/chat", json=payload, timeout=600)
    r.raise_for_status()
    return r.json()["message"]["content"]


def _parse_numbered(output: str, expected: int) -> dict[int, str]:
    found = {}
    for line in output.splitlines():
        m = re.match(r"^\s*(\d+)\s*\|\s*(.*)$", line)
        if m:
            found[int(m.group(1))] = m.group(2).strip()
    return found


LINE_PROMPT = """Tu traduis UNE SEULE réplique d'une consultation médicale tunisienne (derja, mélangée de français écrit en lettres arabes) en français médical clair et soigné.

Règles :
1. Traduis uniquement la réplique donnée. N'ajoute aucune information, aucun conseil, aucun symptôme, aucune phrase.
2. Les verbes derja qui commencent par « ن » sont à la 1re personne du singulier (« je »), jamais « nous ».
3. Les mots français écrits en lettres arabes sont réécrits en français : بنتي = ma fille ; برشا = beaucoup ; لباس = ça va ; الحمد لله = Dieu merci ; الأبلكسيون = application ; على البكري = tôt ; نص ساعة = une demi-heure ; كل يوم = chaque jour ; شهر جاي = le mois prochain ; البارح = hier ; حاضر = d'accord ; نقوم = je me lève ; ما نقومش = je ne me lève pas ; معاش نقوم = je ne me lève plus  ; عسلامة = bonjour ; ولا معاش = ou plus ; معاش برشا = plus beaucoup ; شوية = un peu.
4. Un mot ou un passage incompréhensible : écris [?] à sa place. Ne devine pas.
5. Réponds par la traduction seule, sur une seule ligne, sans guillemets ni commentaire.
6. N'utilise un mot que s'il apparaît dans la réplique. Si une partie est confuse, écris [?].
7. Ne nomme jamais une maladie, un organe ou un examen médical, sauf si le mot arabe correspondant est clairement dans la réplique. Un mot que tu ne comprends pas : recopie-le tel quel ou écris [?].
8. Si tu n'es pas sûr du sens de la réplique, écris uniquement [?]. Ne la remplace jamais par une phrase courante comme « je vais bien » ou « merci »."""

ROLE_HINT = {
    "doctor": "le médecin (il s'adresse au patient, avec « vous »)",
    "patient": "le patient (il parle de lui, avec « je »)",
}


def _translate_one(speaker: str, text: str) -> str:
    role = ROLE_HINT.get(speaker, speaker)
    out = _ollama(
        [
            {"role": "system", "content": LINE_PROMPT},
            {"role": "user", "content": f"Locuteur : {role}\nRéplique : {text}"},
        ],
        num_predict=250,
    )
    fr = " ".join(out.strip().splitlines()).strip()
    fr = re.sub(r"^(Traduction|Réplique|Docteur|Patient)\s*:\s*", "", fr).strip().strip('"')
    return fr or "[?]"


HALLUCINATIONS = ["الاشتراك", "اشترك", "ترجمة", "القناة"]


def translate_segments(segments: list[dict]) -> list[str]:
    translations = []
    for seg in segments:
        if any(word in seg["text"] for word in HALLUCINATIONS):
            translations.append("[?] Transcription douteuse, ignorée")
            continue
        try:
            fr = _translate_one(seg["speaker"], seg["text"])
        except Exception:
            logger.exception("Traduction échouée pour une réplique")
            fr = "[?]"
        src_words = max(len(seg["text"].split()), 3)
        if fr != "[?]" and len(fr.split()) > 3 * src_words:
            fr = f"[?] {fr}"
        if seg.get("low_confidence") and not fr.startswith("[?]"):
            fr = f"[à vérifier] {fr}"
        translations.append(fr)
    return translations

def generate_summary(segments: list[dict], translations: list[str]) -> dict:
    def _is_reliable(t: str) -> bool:
     return "[?]" not in t and "[à vérifier]" not in t
    reliable = [(s, t) for s, t in zip(segments, translations) if _is_reliable(t)]
    lines = "\n".join(f"[{s['speaker']}] {t}" for s, t in reliable)
    patient_text = "\n".join(t for s, t in reliable if s["speaker"] == "patient") or "(aucune parole du patient)"
    content = _ollama(
        [
            {"role": "system", "content": SUMMARY_PROMPT},
            {
                "role": "user",
                "content": f"Transcription :\n{lines}\n\nParoles du patient uniquement :\n{patient_text}",
            },
        ],
        as_json=True,
    )
    data = json.loads(content)

    for key in ["mots_cles", "symptomes", "resultats_discutes", "actions_proposees", "points_incertains"]:
        value = data.get(key)
        if isinstance(value, list):
            data[key] = [str(x) for x in value]
        elif isinstance(value, str) and value.strip():
            data[key] = [value]
        else:
            data[key] = []
    if not isinstance(data.get("motif"), str):
        data["motif"] = ""
    data["motif"] = "Consultation de suivi"
    return data  
    


def build_report(consultation_id):
    from consultations.models import Consultation

    c = Consultation.objects.get(pk=consultation_id)
    segments = c.segments or []
    if not segments:
        c.report_status = Consultation.ReportStatus.ERROR
        c.summary = {"error": "Aucune parole transcrite pendant la consultation."}
        c.save(update_fields=["report_status", "summary"])
        return
    

    c.report_status = Consultation.ReportStatus.GENERATING
    c.save(update_fields=["report_status"])
    try:
        # Calculs lents : en dehors de tout verrou
        translations = translate_segments(segments)
        summary = generate_summary(segments, translations)
        summary["mots_cles"] = summary.get("mots_cles") or []
        summary["traduction"] = "\n".join(
            f"[{s['speaker']}] {t}" for s, t in zip(segments, translations)
        )
        fr_by_key = {(s.get("at"), s["text"]): t for s, t in zip(segments, translations)}

        # Sauvegarde courte : on relit la liste ACTUELLE et on ajoute seulement "fr"
        with transaction.atomic():
            c = Consultation.objects.select_for_update().get(pk=consultation_id)
            c.segments = [
                {**s, "fr": fr_by_key[(s.get("at"), s["text"])]}
                if (s.get("at"), s["text"]) in fr_by_key
                else s
                for s in (c.segments or [])
            ]
            c.summary = summary
            c.report_status = Consultation.ReportStatus.DONE
            c.save(update_fields=["segments", "summary", "report_status"])
    except Exception as e:
        logger.exception("Génération du rapport échouée")
        Consultation.objects.filter(pk=consultation_id).update(
            summary={"error": str(e)},
            report_status=Consultation.ReportStatus.ERROR,
        )
    