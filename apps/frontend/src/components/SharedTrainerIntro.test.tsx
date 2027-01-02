import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"
import { emptyTrainerProfile, trainerProfileKeys, type TrainerProfile } from "@/lib/trainerProfile"

import { SharedTrainerIntro } from "./SharedTrainerIntro"

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn() } }))

const renderIntro = (profile?: TrainerProfile) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  if (profile) queryClient.setQueryData(trainerProfileKeys.ofTrainer("t1"), profile)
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

  it("stays empty when the profile cannot be read (e.g. the sharing ended)", async () => {
    vi.mocked(api.get).mockImplementation(() => {
      throw new Error("404")
    })
    const { container } = renderIntro()
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("trainers/t1/profile"))
    expect(container).toBeEmptyDOMElement()
  })

  it("stays empty when the trainer has not filled the profile", () => {
    const { container } = renderIntro(emptyTrainerProfile)
    expect(container).toBeEmptyDOMElement()
  })
})
