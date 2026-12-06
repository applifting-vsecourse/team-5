import { type useNavigate } from "@tanstack/react-router"

export function leavePlanForRecord(
  navigate: ReturnType<typeof useNavigate>,
  dogId: string,
  activityId: string,
) {
  void navigate({
    to: "/dogs/$dogId/activities/$activityId",
    params: { dogId, activityId },
    replace: true,
  })
}
