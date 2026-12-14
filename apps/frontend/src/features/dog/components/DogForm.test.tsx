import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { DogForm } from "./DogForm"

function make400Error(message: string | string[]) {
  const response = new Response(JSON.stringify({ message }), {
    status: 400,
    headers: { "content-type": "application/json" },
  })
  const request = new Request("http://localhost/api/dogs", { method: "POST" })
  const error = new HTTPError(response, request, {} as never)
  error.data = { message }
  return error
}

describe("DogForm", () => {
  const createObjectURLMock = vi.fn(() => "blob:test-photo-url")
  const revokeObjectURLMock = vi.fn()

  beforeEach(() => {
    createObjectURLMock.mockClear()
    revokeObjectURLMock.mockClear()
    window.URL.createObjectURL = createObjectURLMock
    window.URL.revokeObjectURL = revokeObjectURLMock
  })

  it("submits all filled fields including color, disciplines, weight, birthDate and photo", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <DogForm
        submitLabel="Vytvořit psa"
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByLabelText(/jméno psa \*/i), "Rex")
    await user.type(screen.getByLabelText(/plemeno/i), "Německý ovčák")
    await user.type(screen.getByLabelText(/datum narození/i), "2022-05-10")
    await user.type(screen.getByLabelText(/váha/i), "32.5")
    await user.click(screen.getByRole("radio", { name: "Barva 4" }))
    await user.click(screen.getByRole("checkbox", { name: /canicross/i }))

    const customInput = screen.getByLabelText(/název vlastní disciplíny/i)
    await user.type(customInput, "Agility{enter}")

    const photo = new File(["img"], "rex.jpg", { type: "image/jpeg" })
    await user.upload(screen.getByTestId("dog-photo-input"), photo)

    await user.click(screen.getByRole("button", { name: "Vytvořit psa" }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: "Rex",
        breed: "Německý ovčák",
        birthDate: "2022-05-10",
        weightKg: 32.5,
        color: 4,
        disciplines: ["Canicross", "Agility"],
        photo,
        removePhoto: false,
      })
    })
  })

  it("submits null weightKg when optional fields are left empty", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <DogForm
        submitLabel="Vytvořit psa"
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByLabelText(/jméno psa \*/i), "Alík")
    await user.click(screen.getByRole("button", { name: "Vytvořit psa" }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: "Alík",
        breed: "",
        birthDate: "",
        weightKg: null,
        color: 1,
        disciplines: [],
        photo: null,
        removePhoto: false,
      })
    })
  })

  it("shows Czech validation errors for required name, future birthDate and invalid weight", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <DogForm
        submitLabel="Vytvořit psa"
        onSubmit={onSubmit}
      />,
    )

    await user.type(screen.getByLabelText(/datum narození/i), "2099-01-01")
    await user.type(screen.getByLabelText(/váha/i), "0.05")
    await user.click(screen.getByRole("button", { name: "Vytvořit psa" }))

    await waitFor(() => {
      expect(screen.getByText("Jméno psa je povinné")).toBeInTheDocument()
      expect(screen.getByText("Datum narození nesmí být v budoucnosti.")).toBeInTheDocument()
      expect(screen.getByText("Váha musí být alespoň 0,1 kg.")).toBeInTheDocument()
    })
    expect(screen.getByLabelText(/jméno psa \*/i)).toHaveAttribute("aria-invalid", "true")
    expect(onSubmit).not.toHaveBeenCalled()

    // Weight over 200 kg
    const weightInput = screen.getByLabelText(/váha/i)
    await user.clear(weightInput)
    await user.type(weightInput, "250")
    await user.click(screen.getByRole("button", { name: "Vytvořit psa" }))

    await waitFor(() => {
      expect(screen.getByText("Maximální váha je 200 kg.")).toBeInTheDocument()
    })

    // Weight with 3 decimal places
    await user.clear(weightInput)
    await user.type(weightInput, "12.345")
    await user.click(screen.getByRole("button", { name: "Vytvořit psa" }))

    await waitFor(() => {
      expect(screen.getByText("Váha může mít nejvýš dvě desetinná místa.")).toBeInTheDocument()
    })
  })

  it("sets removePhoto when removing an initial photo and clears it if a new photo is uploaded", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <DogForm
        defaultValues={{ name: "Baryk", color: 2 }}
        initialPhotoUrl="https://example.com/baryk.jpg"
        submitLabel="Uložit změny"
        onSubmit={onSubmit}
      />,
    )

    await user.click(screen.getByRole("button", { name: /odstranit fotku/i }))
    await user.click(screen.getByRole("button", { name: "Uložit změny" }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          photo: null,
          removePhoto: true,
        }),
      )
    })

    // Uploading a new photo resets removePhoto back to false
    const newPhoto = new File(["new"], "new.png", { type: "image/png" })
    await user.upload(screen.getByTestId("dog-photo-input"), newPhoto)
    await user.click(screen.getByRole("button", { name: "Uložit změny" }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenLastCalledWith(
        expect.objectContaining({
          photo: newPhoto,
          removePhoto: false,
        }),
      )
    })
  })

  it("validates photo format and max size", () => {
    render(
      <DogForm
        submitLabel="Vytvořit psa"
        onSubmit={vi.fn()}
      />,
    )

    const fileInput = screen.getByTestId("dog-photo-input")

    const pdfFile = new File(["pdf"], "doc.pdf", { type: "application/pdf" })
    fireEvent.change(fileInput, { target: { files: [pdfFile] } })
    expect(
      screen.getByText("Podporovány jsou pouze obrázky ve formátu JPG, PNG nebo HEIC."),
    ).toBeInTheDocument()

    const bigFile = new File([new Uint8Array(11 * 1024 * 1024)], "big.jpg", {
      type: "image/jpeg",
    })
    fireEvent.change(fileInput, { target: { files: [bigFile] } })
    expect(screen.getByText("Fotka může mít maximálně 10 MB.")).toBeInTheDocument()
  })

  it("displays server 400 field errors next to the offending field", async () => {
    const user = userEvent.setup()
    const onSubmit = vi
      .fn()
      .mockRejectedValue(make400Error(["name must be shorter than or equal to 40 characters"]))

    render(
      <DogForm
        defaultValues={{ name: "Baryk" }}
        submitLabel="Uložit změny"
        onSubmit={onSubmit}
      />,
    )

    await user.click(screen.getByRole("button", { name: "Uložit změny" }))

    await waitFor(() => {
      expect(screen.getByText("Může mít nejvýše 40 znaků.")).toBeInTheDocument()
    })
  })

  it("calls onCancel when cancel button is clicked", async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()

    render(
      <DogForm
        submitLabel="Vytvořit psa"
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    )

    await user.click(screen.getByRole("button", { name: "Zrušit" }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
