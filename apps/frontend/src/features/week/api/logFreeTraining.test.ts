import { expect, it, vi } from "vitest"
import { ZodError } from "zod"

import { apiUrl, http, HttpResponse, server } from "@/test/msw"

import { logFreeTraining } from "./logFreeTraining"

it("keeps the selected local day and omits blank optional fields", async () => {
  const completedAt = new Date("2026-12-05T12:00:00").toISOString()
  const onPost = vi.fn()
  server.use(
    http.post(apiUrl("dogs/dog/activities"), async ({ request }) => {
      onPost(await request.json())
      return HttpResponse.json({ id: "record", title: "Walk", status: "COMPLETED", completedAt })
    }),
  )
  const result = await logFreeTraining({
    dogId: "dog",
    title: " Walk ",
    date: "2026-12-05",
    rate: "",
    note: " ",
  })
  expect(onPost).toHaveBeenCalledWith({ title: "Walk", completedAt })
  expect(result.completedAt).toEqual(new Date(completedAt))
})

it("rejects a malformed saved record", async () => {
  server.use(http.post(apiUrl("dogs/dog/activities"), () => HttpResponse.json({})))
  await expect(
    logFreeTraining({ dogId: "dog", title: "Walk", date: "2026-12-05", rate: "90", note: "Good" }),
  ).rejects.toBeInstanceOf(ZodError)
})
