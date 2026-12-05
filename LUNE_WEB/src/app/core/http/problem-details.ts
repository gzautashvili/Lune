import { HttpErrorResponse } from '@angular/common/http';
import type { FieldTree, ValidationError } from '@angular/forms/signals';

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

export function errorMessage(error: unknown): string | null {
  return error ? problemMessage(toProblemDetails(error)) : null;
}

export function problemErrors(problem: ProblemDetails | null): string[] {
  return Object.values(problem?.errors ?? {}).flat();
}

export function firstProblemMessage(problem: ProblemDetails): string {
  return problemErrors(problem)[0] ?? problemMessage(problem);
}

export function serverErrors(
  form: object,
  problem: ProblemDetails,
): { errors: ValidationError.WithOptionalFieldTree[]; message: string | null } {
  const fields = form as Record<string, FieldTree<unknown> | undefined>;
  const errors: ValidationError.WithOptionalFieldTree[] = [];
  const unmatched: string[] = [];
  for (const [key, messages] of Object.entries(problem.errors ?? {})) {
    const fieldTree = fields[key.charAt(0).toLowerCase() + key.slice(1)];
    for (const message of messages) {
      if (fieldTree) errors.push({ kind: 'server', message, fieldTree });
      else unmatched.push(message);
    }
  }
  const message = unmatched.length
    ? unmatched.join(' ')
    : errors.length
      ? null
      : problemMessage(problem);
  return { errors, message };
}
