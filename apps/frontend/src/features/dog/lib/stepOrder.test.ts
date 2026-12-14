import { reorderStepsByIds, walkOrderIds } from "./stepOrder"

const step = (id: string, position: number, parentId: string | null = null) => ({
  id,
  position,
  parentId,
})

describe("walkOrderIds", () => {
  it("walks sub-steps before the parent, then the main path", () => {
    expect(
      walkOrderIds([
        step("a", 0),
        step("b", 1),
        step("b1", 0, "b"),
        step("b2", 1, "b"),
        step("c", 2),
      ]),
    ).toEqual(["a", "b1", "b2", "b", "c"])
  })
})

describe("reorderStepsByIds", () => {
  it("reorders root steps while keeping sub-steps attached to their parent", () => {
    const result = reorderStepsByIds(
      [step("a", 0), step("b", 1), step("b1", 0, "b"), step("c", 2)],
      ["b", "c", "a"],
    )
    expect(result.map((item) => item.id)).toEqual(["b", "b1", "c", "a"])
    expect(result.filter((item) => item.parentId === null).map((item) => item.position)).toEqual([
      0, 1, 2,
    ])
  })

  it("reorders child steps without moving roots", () => {
    const result = reorderStepsByIds(
      [step("a", 0), step("b", 1), step("b1", 0, "b"), step("b2", 1, "b")],
      ["b2", "b1"],
    )
    expect(result.map((item) => item.id)).toEqual(["a", "b", "b2", "b1"])
  })
})
