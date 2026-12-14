export const ErrorSource = {
  BACKEND: 'BACKEND',
  FRONTEND: 'FRONTEND',
} as const;
export type ErrorSource = (typeof ErrorSource)[keyof typeof ErrorSource];

export type ErrorLog = {
  id: string;
  source: ErrorSource;
  fingerprint: string;
  statusCode: number | null;
  method: string | null;
  path: string;
  message: string;
  stack: string | null;
  userId: string | null;
  createdAt: Date;
};
