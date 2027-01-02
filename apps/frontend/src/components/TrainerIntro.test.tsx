import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { emptyTrainerProfile } from "@/lib/trainerProfile"

import { TrainerIntro } from "./TrainerIntro"

describe("TrainerIntro", () => {
  it("renders nothing for an empty profile", () => {
    const { container } = render(<TrainerIntro profile={emptyTrainerProfile} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("shows the introduction, disciplines and contact as plain text", () => {
    render(
      <TrainerIntro
        profile={{
          disciplines: ["Poslušnost", "Nosework"],
          bio: "Trénuji psy 10 let.",
          contact: "<b>777 123 456</b>",
        }}
      />,
    )
    expect(screen.getByText("Trénuji psy 10 let.")).toBeInTheDocument()
    const disciplines = screen.getByRole("list", { name: "Disciplíny trenéra" })
    expect(disciplines).toHaveTextContent("PoslušnostNosework")
    expect(screen.getByText("<b>777 123 456</b>")).toBeInTheDocument()
  })
})
