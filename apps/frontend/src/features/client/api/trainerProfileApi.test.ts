import { describe, expect, it } from "vitest"

import { verifyInvitationSchema } from "./invitationApi"
import { splitDisciplines, trainerProfileFormSchema } from "./trainerProfileApi"

describe("trainer profile form values", () => {
  it("splits disciplines by comma and drops blanks", () => {
    expect(splitDisciplines(" Poslušnost , ,Nosework,")).toEqual(["Poslušnost", "Nosework"])
  })

  it("limits the introduction to 300 characters and disciplines to 10", () => {
    const valid = { disciplines: "", bio: "a".repeat(300), contact: "" }
    expect(trainerProfileFormSchema.safeParse(valid).success).toBe(true)
    expect(trainerProfileFormSchema.safeParse({ ...valid, bio: "a".repeat(301) }).success).toBe(
      false,
    )
    expect(
      trainerProfileFormSchema.safeParse({
        ...valid,
        disciplines: Array.from({ length: 11 }, (_, index) => `D${index}`).join(","),
      }).success,
    ).toBe(false)
  })

  it("reads an invitation without a trainer profile as an empty one", () => {
    expect(
      verifyInvitationSchema.parse({ valid: true, code: "ABCD1234", trainerName: "Marek" })
        .trainerProfile,
    ).toEqual({ disciplines: [], bio: null, contact: null })
  })
})
