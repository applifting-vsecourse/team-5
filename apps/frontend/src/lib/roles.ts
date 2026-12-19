type RoleBearer = { role?: string | null } | null | undefined

/**
 * True for accounts operating in the trainer area (`trainer` and `admin`).
 * Matches the backend role checks for client/trainer endpoints.
 */
export function isTrainer(user: RoleBearer): boolean {
  return user?.role === "trainer" || user?.role === "admin"
}

/**
 * True only for the `trainer` role, admin excluded. Use it where the backend
 * checks `role === "trainer"` (e.g. accepting an invitation is refused only to
 * trainers) or where the UI speaks about the trainer's own clients.
 */
export function hasTrainerRole(user: RoleBearer): boolean {
  return user?.role === "trainer"
}

/**
 * True only for strict `trainer` accounts — matches `GoalTemplatesService`
 * on the backend, which restricts templates to `role === "trainer"`.
 */
export function canUseGoalTemplates(user: RoleBearer): boolean {
  return hasTrainerRole(user)
}

/** Czech display label for the account role badge. */
export function roleLabel(user: RoleBearer): string {
  if (user?.role === "trainer") return "Trenér"
  if (user?.role === "admin") return "Administrátor"
  return "Psovod"
}
