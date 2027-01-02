import { describe, expect, it } from "vitest"

import { clientKeys } from "@/lib/clientKeys"
import { conversationKeys } from "@/lib/conversationKeys"
import { dogKeys } from "@/lib/dogKeys"
import { weekKeys } from "@/lib/weekKeys"

describe("query key factories", () => {
  it("nests dog detail sub-resources under dogKeys.detail(dogId)", () => {
    const detail = dogKeys.detail("dog-1")
    expect(dogKeys.plan("dog-1").slice(0, detail.length)).toEqual(detail)
    expect(dogKeys.goals("dog-1").slice(0, detail.length)).toEqual(detail)
    expect(dogKeys.activities("dog-1").slice(0, detail.length)).toEqual(detail)
    expect(
      dogKeys.activitiesPage("dog-1", 2, 10).slice(0, dogKeys.activities("dog-1").length),
    ).toEqual(dogKeys.activities("dog-1"))
    expect(dogKeys.plannedTrainings("dog-1").slice(0, detail.length)).toEqual(detail)
    expect(dogKeys.notes("dog-1").slice(0, detail.length)).toEqual(detail)
    expect(dogKeys.metrics("dog-1").slice(0, detail.length)).toEqual(detail)
  })

  it("keeps week training lists separate from week and owner metrics under weekKeys.all", () => {
    const weekStart = "2026-11-02"
    const week = weekKeys.week(weekStart)
    const weekMetrics = weekKeys.weekMetrics(weekStart)
    const range = weekKeys.range("2026-11-02", "2026-12-13")
    const ownerMetrics = weekKeys.ownerMetrics()

    expect(week.slice(0, weekKeys.weeks().length)).toEqual(weekKeys.weeks())
    expect(weekMetrics.slice(0, weekKeys.weeks().length)).not.toEqual(weekKeys.weeks())
    expect(ownerMetrics.slice(0, weekKeys.weeks().length)).not.toEqual(weekKeys.weeks())
    expect(range.slice(0, weekKeys.ranges().length)).toEqual(weekKeys.ranges())
    expect(weekMetrics[0]).toBe(weekKeys.all[0])
    expect(ownerMetrics[0]).toBe(weekKeys.all[0])
  })

  it("nests client invitations and overview under clientKeys.all", () => {
    expect(clientKeys.invitation("ABC123").slice(0, clientKeys.invitations().length)).toEqual(
      clientKeys.invitations(),
    )
    expect(clientKeys.overview()[0]).toBe(clientKeys.all[0])
  })

  it("builds stable conversation, updates, and unread reply keys", () => {
    expect(conversationKeys.detail("act-1")).toEqual(["training-conversation", "act-1"])
    expect(conversationKeys.updates()).toEqual(["training-updates"])
    expect(conversationKeys.unreadReplies()).toEqual(["unread-training-replies"])
  })
})
