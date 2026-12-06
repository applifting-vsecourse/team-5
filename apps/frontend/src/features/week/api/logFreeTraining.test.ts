import { beforeEach, expect, it, vi } from "vitest"
import { ZodError } from "zod"

import { api } from "@/lib/api-client"

import { logFreeTraining } from "./logFreeTraining"

vi.mock("@/lib/api-client", () => ({ api: { post: vi.fn() } }))
beforeEach(() => vi.resetAllMocks())

it("keeps the selected local day and omits blank optional fields", async () => {
  const completedAt = new Date("2026-12-05T12:00:00").toISOString()
  vi.mocked(api.post).mockReturnValue({
    json: () => Promise.resolve({ id: "record", title: "Walk", status: "COMPLETED", completedAt }),
  } as never)
  const result = await logFreeTraining({
    dogId: "dog",
    title: " Walk ",
    date: "2026-12-05",
    rate: "",
    note: " ",
  })
  expect(api.post).toHaveBeenCalledWith("dogs/dog/activities", {
    json: { title: "Walk", completedAt },
  })
  expect(result.completedAt).toEqual(new Date(completedAt))
})

it("rejects a malformed saved record", async () => {
  vi.mocked(api.post).mockReturnValue({ json: () => Promise.resolve({}) } as never)
  await expect(
    logFreeTraining({ dogId: "dog", title: "Walk", date: "2026-12-05", rate: "90", note: "Good" }),
  ).rejects.toBeInstanceOf(ZodError)
})
