import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { emptyTrainerProfile, trainerProfileKeys, type TrainerProfile } from "@/lib/trainerProfile"

import { SharedTrainerIntro } from "./SharedTrainerIntro"

const renderIntro = (profile: TrainerProfile) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  queryClient.setQueryData(trainerProfileKeys.ofTrainer("t1"), profile)
  return render(
    <QueryClientProvider client={queryClient}>
      <SharedTrainerIntro trainerId="t1" />
    </QueryClientProvider>,
  )
}

describe("SharedTrainerIntro", () => {
  it("shows the shared trainer's introduction", () => {
    renderIntro({ disciplines: ["Agility"], bio: "Trénuji 12 let.", contact: "777 123 456" })
    expect(screen.getByText("Trénuji 12 let.")).toBeInTheDocument()
    expect(screen.getByRole("list", { name: "Disciplíny trenéra" })).toHaveTextContent("Agility")
    expect(screen.getByText("777 123 456")).toBeInTheDocument()
  })

  it("stays empty when the trainer has not filled the profile", () => {
    const { container } = renderIntro(emptyTrainerProfile)
    expect(container).toBeEmptyDOMElement()
  })
})
