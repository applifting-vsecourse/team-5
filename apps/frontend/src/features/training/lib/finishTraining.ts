export const mistakeSuggestions = ["Předbíhal", "Čichal po zemi", "Nereagoval napoprvé"]
export const selectedClass =
  "min-h-touch flex-1 rounded-control text-sm font-bold data-[state=on]:bg-hero data-[state=on]:text-hero-foreground"

export function isValidTrainingVideoUrl(value: string) {
  if (!value) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}
