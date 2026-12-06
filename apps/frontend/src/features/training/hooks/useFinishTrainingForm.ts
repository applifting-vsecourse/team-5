import { useRef, useState } from "react"

import type {
  CompleteTrainingInput,
  FocusLevel,
  MistakeLevel,
  SleepQuality,
  TrainingEnvironment,
} from "@/features/training/api/trainingSchemas"
import { useCompleteTraining } from "@/features/training/hooks/useCompleteTraining"
import { isValidTrainingVideoUrl, mistakeSuggestions } from "@/features/training/lib/finishTraining"
import type { FinishTrainingFormProps } from "@/features/training/lib/finishTrainingTypes"

export function useFinishTrainingForm({
  trainingId,
  dog,
  goal,
  plannedDurationMinutes,
  stepCount,
  zpet,
  onSubmit: customOnSubmit,
  isPending: isPendingProp,
}: FinishTrainingFormProps) {
  const complete = useCompleteTraining(trainingId, dog.id, zpet)
  const isPending = isPendingProp ?? complete.isPending
  const submissionLock = useRef(false)
  const [successRate, setRate] = useState<number | null>(null)
  const [focus, setFocus] = useState<FocusLevel | null>(null)
  const [sleepQuality, setSleepQuality] = useState<SleepQuality | null>(null)
  const [environment, setEnvironment] = useState<TrainingEnvironment | null>(null)
  const [repeatedMistakes, setMistakes] = useState<MistakeLevel | null>(null)
  const [mistakeDetails, setDetails] = useState<string[]>([])
  const [customMistakes, setCustomMistakes] = useState<string[]>([])
  const [shouldAddCustom, setAddCustom] = useState(false)
  const [customMistake, setCustomMistake] = useState("")
  const [videoUrl, setVideo] = useState("")
  const [videoUrlError, setVideoUrlError] = useState("")
  const [note, setNote] = useState("")
  const addCustom = () => {
    const value = customMistake.trim()
    if (!value || value.length > 60 || mistakeDetails.length >= 10) return
    const existing = [...mistakeSuggestions, ...customMistakes].find(
      (item) => item.toLocaleLowerCase("cs-CZ") === value.toLocaleLowerCase("cs-CZ"),
    )
    const next = existing ?? value
    if (!existing) setCustomMistakes((items) => [...items, value])
    setDetails((items) => (items.includes(next) ? items : [...items, next]))
    setCustomMistake("")
    setAddCustom(false)
  }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (submissionLock.current || isPending) return
    const trimmedVideoUrl = videoUrl.trim()
    if (!isValidTrainingVideoUrl(trimmedVideoUrl)) {
      setVideoUrlError("Zadej platný odkaz začínající http:// nebo https://.")
      return
    }
    setVideoUrlError("")
    const payload: CompleteTrainingInput = {}
    if (successRate !== null) payload.successRate = successRate
    if (focus) payload.focus = focus
    if (sleepQuality) payload.sleepQuality = sleepQuality
    if (environment) payload.environment = environment
    if (repeatedMistakes) payload.repeatedMistakes = repeatedMistakes
    if (repeatedMistakes === "YES" && mistakeDetails.length) payload.mistakeDetails = mistakeDetails
    if (trimmedVideoUrl) payload.videoUrl = trimmedVideoUrl
    if (note.trim()) payload.note = note.trim()
    submissionLock.current = true
    try {
      if (customOnSubmit) await customOnSubmit(payload)
      else await complete.mutateAsync(payload)
    } catch {
      // The mutation reports failure; retain every field for a retry.
    } finally {
      submissionLock.current = false
    }
  }

  return {
    trainingId,
    dog,
    goal,
    plannedDurationMinutes,
    stepCount,
    zpet,
    complete,
    isPending,
    successRate,
    setRate,
    focus,
    setFocus,
    sleepQuality,
    setSleepQuality,
    environment,
    setEnvironment,
    repeatedMistakes,
    setMistakes,
    mistakeDetails,
    setDetails,
    customMistakes,
    shouldAddCustom,
    setAddCustom,
    customMistake,
    setCustomMistake,
    videoUrl,
    setVideo,
    videoUrlError,
    setVideoUrlError,
    note,
    setNote,
    addCustom,
    submit,
  }
}
