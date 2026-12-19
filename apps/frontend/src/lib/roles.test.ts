import { describe, expect, it } from "vitest"

import { canUseGoalTemplates, hasTrainerRole, isTrainer, roleLabel } from "./roles"

describe("roles helpers", () => {
  it("recognises trainer and admin in isTrainer", () => {
    expect(isTrainer({ role: "trainer" })).toBe(true)
    expect(isTrainer({ role: "admin" })).toBe(true)
    expect(isTrainer({ role: "user" })).toBe(false)
    expect(isTrainer({ role: null })).toBe(false)
    expect(isTrainer(undefined)).toBe(false)
    expect(isTrainer(null)).toBe(false)
  })

  it("tells the trainer role apart from admin", () => {
    expect(hasTrainerRole({ role: "trainer" })).toBe(true)
    expect(hasTrainerRole({ role: "admin" })).toBe(false)
    expect(hasTrainerRole({ role: "user" })).toBe(false)
    expect(hasTrainerRole(undefined)).toBe(false)
  })

  it("restricts goal templates strictly to trainer role", () => {
    expect(canUseGoalTemplates({ role: "trainer" })).toBe(true)
    expect(canUseGoalTemplates({ role: "admin" })).toBe(false)
    expect(canUseGoalTemplates({ role: "user" })).toBe(false)
    expect(canUseGoalTemplates(null)).toBe(false)
  })

  it("formats Czech role labels", () => {
    expect(roleLabel({ role: "trainer" })).toBe("Trenér")
    expect(roleLabel({ role: "admin" })).toBe("Administrátor")
    expect(roleLabel({ role: "user" })).toBe("Psovod")
    expect(roleLabel(undefined)).toBe("Psovod")
  })
})
