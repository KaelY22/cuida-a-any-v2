export interface ThemeDef {
  id: string;
  name: string;
  swatch: [string, string, string];
}

export const DEFAULT_THEME_ID = 'luz-de-tarde';

export const THEMES: Record<string, ThemeDef> = {
  [DEFAULT_THEME_ID]: { id: DEFAULT_THEME_ID, name: 'Luz de tarde', swatch: ['#fdf3e6', '#d47a4d', '#6b3f60'] },
  lavanda: { id: 'lavanda', name: 'Rincón lavanda', swatch: ['#efe6ff', '#b48ce0', '#5b3d82'] },
};

export function isThemeId(value: unknown): value is string {
  return typeof value === 'string' && Object.hasOwn(THEMES, value);
}
