export const clientKeys = {
  all: ["clients"] as const,
  lists: () => [...clientKeys.all, "list"] as const,
  details: () => [...clientKeys.all, "detail"] as const,
  detail: (id: string) => [...clientKeys.details(), id] as const,
  invitations: () => [...clientKeys.all, "invitations"] as const,
  invitation: (code: string) => [...clientKeys.invitations(), code] as const,
  overview: () => [...clientKeys.all, "overview"] as const,
}
