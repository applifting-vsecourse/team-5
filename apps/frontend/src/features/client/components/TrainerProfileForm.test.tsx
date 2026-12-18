import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { trainerProfileKeys } from "@/lib/trainerProfile"

import * as profileApi from "@/features/client/api/trainerProfileApi"

import { TrainerProfileForm } from "./TrainerProfileForm"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const renderForm = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  queryClient.setQueryData(trainerProfileKeys.own(), {
    disciplines: ["Poslušnost"],
    bio: "Ahoj",
    contact: null,
  })
  render(
    <QueryClientProvider client={queryClient}>
      <TrainerProfileForm />
    </QueryClientProvider>,
  )
  return queryClient
}

describe("TrainerProfileForm", () => {
  const update = vi.spyOn(profileApi, "updateTrainerProfile")
  beforeEach(() => {
    update.mockReset()
    update.mockResolvedValue({
      disciplines: ["Poslušnost", "Agility"],
      bio: "Nové",
      contact: "web",
    })
  })

  it("prefills the saved profile and counts the introduction characters", async () => {
    const user = userEvent.setup()
    renderForm()
    expect(screen.getByLabelText("Disciplíny")).toHaveValue("Poslušnost")
    const bio = screen.getByLabelText("Krátké představení")
    expect(bio).toHaveValue("Ahoj")
    expect(screen.getByText("4 / 300 znaků")).toBeInTheDocument()
    await user.type(bio, "!")
    expect(screen.getByText("5 / 300 znaků")).toBeInTheDocument()
  })

  it("saves the edited values", async () => {
    const user = userEvent.setup()
    renderForm()
    const disciplines = screen.getByLabelText("Disciplíny")
    await user.clear(disciplines)
    await user.type(disciplines, "Poslušnost, Agility")
    await user.type(screen.getByLabelText("Kontakt"), "web")
    await user.click(screen.getByRole("button", { name: "Uložit profil" }))
    expect(update).toHaveBeenCalledWith(
      { disciplines: "Poslušnost, Agility", bio: "Ahoj", contact: "web" },
      expect.anything(),
    )
  })

  it("refuses an introduction over 300 characters without calling the API", async () => {
    const user = userEvent.setup()
    renderForm()
    const bio = screen.getByLabelText("Krátké představení")
    await user.clear(bio)
    await user.click(bio)
    await user.paste("a".repeat(301))
    await user.click(screen.getByRole("button", { name: "Uložit profil" }))
    expect(await screen.findByText("Představení může mít nejvýš 300 znaků.")).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it("keeps what the trainer is typing when the profile is refetched", async () => {
    const user = userEvent.setup()
    const queryClient = renderForm()
    await user.type(screen.getByLabelText("Kontakt"), "777")
    act(() => {
      queryClient.setQueryData(trainerProfileKeys.own(), {
        disciplines: [],
        bio: "Odjinud",
        contact: null,
      })
    })
    expect(screen.getByLabelText("Kontakt")).toHaveValue("777")
    expect(screen.getByLabelText("Krátké představení")).toHaveValue("Ahoj")
  })

  it("counts the introduction without surrounding whitespace, as the server stores it", async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByLabelText("Krátké představení"), "  ")
    expect(screen.getByText("4 / 300 znaků")).toBeInTheDocument()
  })
})
