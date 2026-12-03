import { useState } from 'react'
import type { Difficulty, GameResultPayload, PublicQuestion } from '../../types'
import { useQuestionnaire } from '../../hooks/useQuestionnaire'
import { Button, EmptyState, ProgressBar, Skeleton, WidgetError } from '../ui'

type QuestionnairePayload = Extract<GameResultPayload, { game_type: 'personal_questionnaire' }>

const profileQuestionIds = new Set([
  'first_name', 'last_name', 'age', 'birth_date', 'birth_city', 'marital_status',
  'spouse_name', 'children_count', 'children_names', 'grandchildren_count', 'sibling_name',
  'current_city', 'housing_type', 'country', 'former_occupation', 'notable_school',
  'favorite_dish', 'favorite_hobby',
])

export const QuestionnaireGame = ({
  difficulty,
  onFinish,
  onCompleteProfile,
}: {
  difficulty: Difficulty
  onFinish: (payload: QuestionnairePayload) => void
  onCompleteProfile: () => void
}) => {
  const query = useQuestionnaire(difficulty)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [nameEntry, setNameEntry] = useState('')
  const [startedAt] = useState(() => Date.now())

  if (query.isLoading) return <Skeleton className="h-72 w-full" />
  if (query.isError) return <WidgetError message={query.error.message} onRetry={() => void query.refetch()} />
  const questions = query.data?.questions ?? []
  const current: PublicQuestion | undefined = questions[index]
  const hasProfileQuestions = questions.some((question) => profileQuestionIds.has(question.id))
  if (!current) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="Quelques questions sont disponibles"
          description="Complétez le profil de référence pour ajouter des questions personnelles."
        />
        <Button className="min-h-12" onClick={onCompleteProfile}>Compléter le profil de référence</Button>
      </div>
    )
  }
  const answer = answers[current.id]
  const storeAnswer = (value: unknown) =>
    setAnswers((previous) => ({ ...previous, [current.id]: value }))
  const advance = (answersToSubmit = answers) => {
    setNameEntry('')
    if (index + 1 < questions.length) {
      setIndex((previous) => previous + 1)
      return
    }
    const payload: QuestionnairePayload = {
      game_type: 'personal_questionnaire',
      difficulty,
      answers: answersToSubmit,
      duration_seconds: Math.max(0, Math.round((Date.now() - startedAt) / 1000)),
    }
    onFinish(payload)
  }
  const pass = () => {
    const next = { ...answers }
    delete next[current.id]
    setAnswers(next)
    advance(next)
  }
  const addName = () => {
    const value = nameEntry.trim()
    if (!value) return
    const names = Array.isArray(answer) ? answer.filter((item): item is string => typeof item === 'string') : []
    storeAnswer([...names, value])
    setNameEntry('')
  }

  return (
    <section className="space-y-6" aria-label="Questionnaire d’orientation personnelle">
      {!hasProfileQuestions && (
        <EmptyState
          title="Votre profil de référence est vide"
          description="Vous pouvez répondre aux questions sur le calendrier ou compléter le profil pour ajouter des questions personnelles."
        />
      )}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-base font-semibold text-text">
          <span>Question {index + 1} sur {questions.length}</span>
          <span>{Math.round(((index + 1) / questions.length) * 100)} %</span>
        </div>
        <ProgressBar value={((index + 1) / questions.length) * 100} className="h-3" />
      </div>
      <div className="min-h-24 rounded-xl bg-surface-soft p-5" aria-live="polite">
        <h3 className="text-2xl font-semibold leading-relaxed text-text">{current.text}</h3>
        {current.hint && <p className="mt-2 text-base text-text-muted">{current.hint}</p>}
      </div>
      {current.answer_type === 'choice' && (
        <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Choisissez une réponse">
          {current.options.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={answer === option}
              onClick={() => storeAnswer(option)}
              className={`min-h-14 rounded-xl border-2 px-4 text-lg font-semibold focus-visible:outline focus-visible:outline-4 focus-visible:outline-brand-blue ${
                answer === option ? 'border-brand-teal bg-brand-teal-soft text-brand-teal' : 'border-border bg-surface text-text'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
      {current.answer_type === 'names_list' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="questionnaire-name-entry">Prénom à ajouter</label>
            <input
              id="questionnaire-name-entry"
              value={nameEntry}
              onChange={(event) => setNameEntry(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addName() } }}
              className="min-h-14 min-w-0 flex-1 rounded-xl border border-border px-4 text-lg"
            />
            <Button variant="secondary" className="min-h-14" onClick={addName}>Ajouter</Button>
          </div>
          {Array.isArray(answer) && answer.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Prénoms ajoutés">
              {answer.filter((item): item is string => typeof item === 'string').map((name, nameIndex) => (
                <li key={`${name}-${nameIndex}`} className="rounded-full bg-brand-blue-soft px-4 py-2 text-base text-brand-blue">{name}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {['number', 'text', 'date'].includes(current.answer_type) && (
        <label className="block text-lg font-medium text-text" htmlFor={`answer-${current.id}`}>
          Votre réponse
          <input
            id={`answer-${current.id}`}
            type={current.answer_type === 'number' ? 'number' : current.answer_type === 'date' ? 'date' : 'text'}
            inputMode={current.answer_type === 'number' ? 'numeric' : undefined}
            value={typeof answer === 'string' || typeof answer === 'number' ? answer : ''}
            onChange={(event) => storeAnswer(event.target.value)}
            className="mt-2 min-h-14 w-full rounded-xl border border-border px-4 text-xl"
          />
        </label>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" className="min-h-12" disabled={index === 0} onClick={() => setIndex((previous) => Math.max(0, previous - 1))}>
          Retour
        </Button>
        <div className="flex gap-3">
          <Button variant="ghost" className="min-h-12" onClick={() => pass()}>Passer</Button>
          <Button className="min-h-12 min-w-36" onClick={() => advance()}>
            {index === questions.length - 1 ? 'Terminer' : 'Continuer'}
          </Button>
        </div>
      </div>
    </section>
  )
}
