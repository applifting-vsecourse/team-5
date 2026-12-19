import { toast } from "sonner"

import { api } from "@/lib/api-client"
import { dogSchema, type Dog } from "@/lib/dogSchemas"

import { type CreateDogInput } from "./dogSchemas"

export async function createDog(input: CreateDogInput): Promise<Dog> {
  const json = await api
    .post("dogs", {
      json: {
        name: input.name,
        breed: input.breed ?? undefined,
        birthDate: input.birthDate,
        weightKg: input.weightKg,
        color: input.color,
        disciplines: input.disciplines ?? [],
      },
    })
    .json()

  let dog = dogSchema.parse(json)

  if (input.photo) {
    try {
      const formData = new FormData()
      formData.append("file", input.photo)
      const photoJson = await api.post(`dogs/${dog.id}/photo`, { body: formData }).json()
      dog = dogSchema.parse(photoJson)
    } catch {
      toast.error(
        "Pes byl úspěšně vytvořen, ale nahrání fotky se nezdařilo. Fotku můžete nahrát v úpravě profilu psa.",
      )
    }
  }

  return dog
}
