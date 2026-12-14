import { apiUrl, http, HttpResponse } from "@/test/msw"

export const emptyDogMetrics = {
  timeZone: "Europe/Prague",
  asOf: "2026-11-01",
  weeklyTarget: 3,
  weeklyTrainedDays: 0,
  weeklyTargetReached: false,
  streak: 0,
  successRate: null,
  ratedSessions: 0,
  weeklyChange: null,
  weeks: [],
}

export const emptyTrainerOverview = {
  metrics: {
    activeClients: 0,
    newClientsThisMonth: 0,
    completedThisWeek: 0,
    weeklySessionChange: 0,
    successRate: null,
    weeklyRateChange: null,
    unreadNotes: 0,
  },
  clients: [],
  attention: [],
  activityMatrix: { days: [], rows: [] },
}

// Zod-valid empty responses for full-router integration tests in src/test/.
// Individual tests override specific endpoints via server.use(...).
export const defaultAppHandlers = () => [
  http.get(apiUrl("dogs"), () => HttpResponse.json([])),
  http.get(apiUrl("dogs/:dogId/metrics"), () => HttpResponse.json(emptyDogMetrics)),
  http.get(apiUrl("dogs/:dogId/goals"), () => HttpResponse.json([])),
  http.get(apiUrl("dogs/:dogId/trainings"), () => HttpResponse.json([])),
  http.get(apiUrl("dogs/:dogId/plan"), () => HttpResponse.json([])),
  http.get(apiUrl("dogs/:dogId/notes"), () => HttpResponse.json([])),
  http.get(apiUrl("dogs/:dogId/activities"), ({ request }) => {
    const params = new URL(request.url).searchParams
    return HttpResponse.json({
      items: [],
      total: 0,
      page: Number(params.get("page") ?? 1),
      pageSize: Number(params.get("pageSize") ?? 3),
    })
  }),
  http.get(apiUrl("clients"), () => HttpResponse.json([])),
  http.get(apiUrl("clients/invitations"), () => HttpResponse.json([])),
  http.get(apiUrl("overview/trainer"), () => HttpResponse.json(emptyTrainerOverview)),
  http.get(apiUrl("overview/owner-metrics"), () => HttpResponse.json(emptyDogMetrics)),
  http.get(apiUrl("overview/week-metrics"), () =>
    HttpResponse.json({ weeklyTarget: 3, weeklyTrainedDays: 0 }),
  ),
  http.get(apiUrl("overview/dogs"), () => HttpResponse.json([])),
  http.get(apiUrl("trainings"), () => HttpResponse.json([])),
  http.get(apiUrl("training-replies"), () => HttpResponse.json([])),
  http.get(apiUrl("updates"), () => HttpResponse.json([])),
  http.get(apiUrl("onboarding"), () => HttpResponse.json({ steps: [] })),
]
