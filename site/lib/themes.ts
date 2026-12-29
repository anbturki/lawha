export const THEME_CHOICES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

export function isThemeChoice(value: string | undefined): value is ThemeChoice {
  return THEME_CHOICES.some((theme) => theme === value);
}
