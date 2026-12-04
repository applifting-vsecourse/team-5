import { awaitingReactionSince } from '@/modules/dog/domain/awaiting-reaction';
import {
  fromCalendarDate,
  lastDayOfWeek,
  toCalendarDate,
  todayInAppZone,
} from '@/modules/dog/domain/calendar-date';
import { calculateTrainingMetrics } from '@/modules/dog/domain/training-metrics';
import { TrainerOverviewRepository } from '@/modules/dog/repositories/trainer-overview.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { Injectable } from '@nestjs/common';

const INACTIVE_DAYS = 5;
const LOW_SUCCESS_RATE = 65;
const REPLY_WINDOW_MS = 14 * 86400000;
const MATRIX_DAYS = 14;

function pointChange(change: number | null): string {
  const rounded = change === null ? 0 : Math.round(change);
  if (rounded === 0) return '';
  return ` (${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} b.)`;
}

function shiftCalendarDay(day: string, offset: number): string {
  return toCalendarDate(
    new Date(fromCalendarDate(day).getTime() + offset * 86400000),
  );
}

function averageRate(values: number[]): number | null {
  if (!values.length) return null;
  return (
    Math.round((values.reduce((sum, n) => sum + n, 0) / values.length) * 10) /
    10
  );
}

/** Two Mon–Sun weeks ending with the current week (Figma desktop heatmap). */
function matrixDaysEndingThisWeek(today: string): string[] {
  const weekEnd = lastDayOfWeek(today);
  return Array.from({ length: MATRIX_DAYS }, (_, index) =>
    shiftCalendarDay(weekEnd, index - (MATRIX_DAYS - 1)),
  );
}

@Injectable()
export class TrainerOverviewService {
  constructor(private readonly repository: TrainerOverviewRepository) {}

  async overview(user: Identity, now = new Date()) {
    const connections = await this.repository.inputs(user.id);
    const today = todayInAppZone(now);
    const attention: {
      id: string;
      kind: 'reply' | 'inactive' | 'low-success';
      dog: { id: string; name: string; color: number };
      client: { id: string; name: string };
      label: string;
      activityId: string | null;
      goalId: string | null;
    }[] = [];
    const allLogs = connections
      .flatMap((connection) =>
        connection.client.dogs.flatMap((dog) => dog.workoutLogs),
      )
      .filter((log) => log.completedAt <= now);
    const total = calculateTrainingMetrics(allLogs, 0, now);
    const clients = connections.map((connection) => {
      const client = connection.client;
      const logs = client.dogs
        .flatMap((dog) => dog.workoutLogs)
        .filter((log) => log.completedAt <= now);
      const metrics = calculateTrainingMetrics(logs, 0, now);
      const awaiting: {
        activityId: string;
        title: string;
        status: 'COMPLETED' | 'SKIPPED';
        completedAt: Date;
        since: Date;
        dog: { id: string; name: string; color: number };
      }[] = [];
      const last = logs
        .filter((log) => log.status === 'COMPLETED')
        .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())[0];
      for (const dog of client.dogs) {
        const dogLogs = dog.workoutLogs.filter((log) => log.completedAt <= now);
        const dogMetrics = calculateTrainingMetrics(dogLogs, 0, now);
        const completed = dogLogs.find((log) => log.status === 'COMPLETED');
        const activity = dogLogs[0];
        const quietDays = Math.max(
          0,
          Math.round(
            (fromCalendarDate(today).getTime() -
              fromCalendarDate(
                todayInAppZone(completed?.completedAt ?? dog.createdAt),
              ).getTime()) /
              86400000,
          ),
        );
        const sharedSince = dog.shares[0]?.createdAt ?? dog.createdAt;
        const dogAwaiting = dogLogs.flatMap((log) => {
          const since = awaitingReactionSince(log, {
            ownerId: client.id,
            trainerId: user.id,
            sharedSince,
          });
          return since ? [{ log, since }] : [];
        });
        awaiting.push(
          ...dogAwaiting.map(({ log, since }) => ({
            activityId: log.id,
            title: log.title,
            status: log.status,
            completedAt: log.completedAt,
            since,
            dog: { id: dog.id, name: dog.name, color: dog.color },
          })),
        );
        // The overview only flags recent ones: an old note nobody answered is
        // no longer news, though it stays in the client's queue.
        const unanswered = dogAwaiting
          .filter(
            ({ since }) => since.getTime() >= now.getTime() - REPLY_WINDOW_MS,
          )
          .sort((a, b) => b.since.getTime() - a.since.getTime())[0]?.log;
        const common = {
          dog: { id: dog.id, name: dog.name, color: dog.color },
          client: { id: client.id, name: client.name },
          activityId: activity?.id ?? null,
          goalId: dog.goals[0]?.id ?? null,
        };
        if (unanswered)
          attention.push({
            ...common,
            id: `reply-${dog.id}`,
            kind: 'reply',
            label: unanswered.messages.length
              ? 'Nová zpráva u tréninku'
              : 'Nová poznámka u tréninku',
            activityId: unanswered.id,
          });
        else if (quietDays >= INACTIVE_DAYS)
          attention.push({
            ...common,
            id: `inactive-${dog.id}`,
            kind: 'inactive',
            label: completed
              ? `Bez tréninku ${quietDays} dní`
              : `Zatím bez tréninku · ${quietDays} dní`,
          });
        else if (
          dogMetrics.successRate !== null &&
          dogMetrics.successRate < LOW_SUCCESS_RATE
        )
          attention.push({
            ...common,
            id: `low-success-${dog.id}`,
            kind: 'low-success',
            label: `Úspěšnost ${Math.round(dogMetrics.successRate)} %${pointChange(dogMetrics.weeklyChange)}`,
          });
      }
      return {
        id: client.id,
        name: client.name,
        dogs: client.dogs.map((dog) => ({
          id: dog.id,
          name: dog.name,
          color: dog.color,
        })),
        successRate: metrics.successRate,
        weeks: metrics.weeks.map((week) => ({
          from: week.from,
          successRate: week.successRate,
        })),
        lastTraining: last
          ? { id: last.id, title: last.title, completedAt: last.completedAt }
          : null,
        // Records waiting for this trainer's reaction (#83), oldest first.
        awaiting: awaiting.sort(
          (a, b) =>
            a.since.getTime() - b.since.getTime() ||
            a.activityId.localeCompare(b.activityId),
        ),
      };
    });
    const active = connections.filter(
      (connection) => connection.client.dogs.length > 0,
    );
    const days = matrixDaysEndingThisWeek(today);
    const activityMatrix = {
      days,
      rows: connections
        .filter((connection) => connection.client.dogs.length > 0)
        .map((connection) => {
          const client = connection.client;
          const cells = days.map((day) => {
            const dayLogs = client.dogs.flatMap((dog) =>
              dog.workoutLogs
                .filter(
                  (log) =>
                    log.status === 'COMPLETED' &&
                    log.completedAt <= now &&
                    todayInAppZone(log.completedAt) === day,
                )
                .map((log) => ({
                  id: log.id,
                  dogId: dog.id,
                  completedAt: log.completedAt,
                  successRate: log.successRate,
                })),
            );
            if (!dayLogs.length) {
              return {
                date: day,
                successRate: null as number | null,
                activityId: null as string | null,
                dogId: null as string | null,
              };
            }
            const latest = [...dayLogs].sort(
              (a, b) => b.completedAt.getTime() - a.completedAt.getTime(),
            )[0];
            const rates = dayLogs
              .map((log) => log.successRate)
              .filter((rate): rate is number => rate !== null);
            return {
              date: day,
              successRate: averageRate(rates),
              activityId: latest.id,
              dogId: latest.dogId,
            };
          });
          return {
            clientId: client.id,
            clientName: client.name,
            dogs: client.dogs.map((dog) => ({
              id: dog.id,
              name: dog.name,
              color: dog.color,
            })),
            cells,
            averageSuccessRate: averageRate(
              cells
                .map((cell) => cell.successRate)
                .filter((rate): rate is number => rate !== null),
            ),
          };
        }),
    };
    return {
      metrics: {
        activeClients: active.length,
        newClientsThisMonth: active.filter(
          (connection) =>
            todayInAppZone(connection.createdAt).slice(0, 7) ===
            today.slice(0, 7),
        ).length,
        completedThisWeek: total.weeks[7].completedSessions,
        weeklySessionChange:
          total.weeks[7].completedSessions - total.weeks[6].completedSessions,
        successRate: total.successRate,
        weeklyRateChange: total.weeklyChange,
        unreadNotes: attention.filter((item) => item.kind === 'reply').length,
      },
      clients,
      attention,
      activityMatrix,
    };
  }
}
