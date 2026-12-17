// Appearance choice: System, Light or Moonlight (dark). Pure functions, no DOM.
// The head script in src/layouts/Shell.astro repeats resolveTheme so the page is never painted in the wrong theme.
export const THEME_KEY = 'zahra-florist:theme';
export const THEME_CHOICES = ['system', 'light', 'moon'] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

/** Anything that is not a known choice counts as System, so junk in storage cannot break the page. */
export function parseTheme(raw: string | null | undefined): ThemeChoice {
  return raw === 'light' || raw === 'moon' ? raw : 'system';
}

/** True when the page should use the Moonlight palette. */
export function resolveTheme(choice: ThemeChoice, systemPrefersDark: boolean): boolean {
  if (choice === 'moon') return true;
  if (choice === 'light') return false;
  return systemPrefersDark;
}
