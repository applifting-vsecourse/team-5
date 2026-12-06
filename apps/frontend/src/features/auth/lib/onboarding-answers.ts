// The handler's answer to "Spolupracuješ s trenérem?" only decides whether the
// "Začínáme" checklist offers connecting to a trainer. It is a hint for this
// browser, not account data, so it lives in localStorage (#239).

export type TrainerAnswer = "code" | "later" | "self"

const key = (userId: string) => `trainloop.onboarding.${userId}.trainer`

export function readTrainerAnswer(userId: string): TrainerAnswer | null {
  try {
    const value = window.localStorage.getItem(key(userId))
    return value === "code" || value === "later" || value === "self" ? value : null
  } catch {
    return null
  }
}

export function saveTrainerAnswer(userId: string, answer: TrainerAnswer) {
  try {
    window.localStorage.setItem(key(userId), answer)
  } catch {
    // Private mode or full storage: the checklist then just omits the trainer step.
  }
}
