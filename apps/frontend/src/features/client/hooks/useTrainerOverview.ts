import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { formatDayLong, todayCalendarDate } from "@/lib/calendarDate"

import { trainerOverviewQueryOptions } from "@/features/client/api/trainerOverview"
import type { MatrixRow, TrainerOverviewProps } from "@/features/client/lib/trainerOverviewTypes"

export function useTrainerOverview({ userName, checklist }: TrainerOverviewProps) {
  const [isInviteOpen, setIsInviteOpen] = useState(false)
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [selectedDogId, setSelectedDogId] = useState<string | null>(null)
  const navigate = useNavigate()
  const query = useQuery(trainerOverviewQueryOptions())
  const now = new Date()
  const today = todayCalendarDate()
  const dayHeading = formatDayLong(today)
  const data = query.data
  const metrics = data?.metrics
  const matrix = data?.activityMatrix
  const selectedRow = matrix?.rows.find((row) => row.clientId === selectedClientId) ?? null
  const panelDog =
    selectedRow?.dogs.find((dog) => dog.id === selectedDogId) ?? selectedRow?.dogs[0] ?? null
  const unreadNotes = metrics?.unreadNotes ?? 0

  function selectMatrixRow(row: MatrixRow, dogId?: string | null) {
    setSelectedClientId(row.clientId)
    setSelectedDogId(dogId ?? row.dogs[0]?.id ?? null)
  }

  return {
    userName,
    checklist,
    isInviteOpen,
    setIsInviteOpen,
    setSelectedClientId,
    setSelectedDogId,
    navigate,
    query,
    now,
    today,
    dayHeading,
    data,
    metrics,
    matrix,
    selectedRow,
    panelDog,
    unreadNotes,
    selectMatrixRow,
  }
}
