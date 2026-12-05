import { HttpErrorResponse } from '@angular/common/http';

export interface ProblemDetails {
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
}

export function toProblemDetails(error: unknown): ProblemDetails {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return {
        status: 0,
        title: 'No connection',
        detail: 'The server can’t be reached. Try again.',
      };
    }
    if (error.error && typeof error.error === 'object') {
      return { status: error.status, ...(error.error as ProblemDetails) };
    }
    return { status: error.status, title: error.statusText };
  }
  return { title: 'Something went wrong' };
}

export function problemMessage(problem: ProblemDetails): string {
  return problem.detail ?? problem.title ?? 'Something went wrong';
}
