import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"

import { env } from "@/config/env"

const apiBaseUrl = env.VITE_API_URL.replace(/\/+$/, "")

export const apiUrl = (path: string) => `${apiBaseUrl}/${path.replace(/^\/+/, "")}`

export const server = setupServer()

export { http, HttpResponse }
