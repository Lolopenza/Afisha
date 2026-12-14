export const locales = { ru: "ru-KZ", kk: "kk-KZ", en: "en-KZ" } as const;
export type Locale = keyof typeof locales;
export const locale: Locale = "ru";
export const languageNames: Record<Locale, string> = {
  ru: "Русский",
  kk: "Қазақша",
  en: "English",
};
export const formats = {
  date: new Intl.DateTimeFormat(locales[locale], {
    timeZone: "Asia/Almaty",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }),
  amount: new Intl.NumberFormat(locales[locale], { maximumFractionDigits: 2 }),
};
