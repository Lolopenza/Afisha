import type { Problem } from "./client";
export interface UiError {
  message: string;
  errorCode?: string;
  fields: Record<string, string>;
}
export function toUiError(error: unknown, status = 0): UiError {
  const messages: Record<number, string> = {
    400: "Проверьте введённые данные",
    401: "Войдите в аккаунт",
    403: "Недостаточно прав",
    404: "Событие не найдено",
    409: "Состояние изменилось. Обновите страницу",
    422: "Проверьте поля формы",
    429: "Слишком много запросов. Попробуйте позже",
  };
  const p = error as Problem | undefined;
  const fields: Record<string, string> = {};
  if (Array.isArray(p?.violations))
    for (const v of p.violations)
      if (v?.field) fields[v.field] = "Проверьте значение";
  return {
    message:
      messages[status] ??
      (status ? "Сервис временно недоступен" : "Нет связи с сервером"),
    fields,
    errorCode: p?.errorCode,
  };
}
