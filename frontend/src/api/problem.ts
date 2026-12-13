import type { Problem } from './client';

export interface UiError {
  message: string;
  errorCode?: string;
  fields: Record<string, string>;
}

// Превращает ответ об ошибке (RFC 9457) в текст и ошибки по полям формы
export function toUiError(error: unknown, status?: number): UiError {
  if (error && typeof error === 'object' && ('errorCode' in error || 'detail' in error)) {
    const problem = error as Problem;
    const fields: Record<string, string> = {};
    for (const v of problem.violations ?? []) {
      if (v.field) fields[v.field] = v.message ?? v.code ?? 'Invalid value';
    }
    return {
      message: problem.detail ?? problem.title ?? `HTTP ${problem.status ?? status}`,
      errorCode: problem.errorCode,
      fields,
    };
  }
  return { message: status ? `HTTP ${status}` : 'Сервер недоступен', fields: {} };
}
