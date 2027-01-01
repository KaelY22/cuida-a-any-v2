import { CATALOG_BY_ID, themeItemId, type CatalogItem } from '../content/catalog';
import { DEFAULT_THEME_ID, isThemeId } from '../content/themes';
import { checkAchievements } from './achievements';
import { spendCoins } from './coins';
import { emit } from './events';
import { getState, saveGame, setBackground } from './state';

export type BuyResult = { ok: true; item: CatalogItem } | { ok: false; reason: 'unknown' | 'owned' | 'insufficient' };

export function isOwned(id: string): boolean {
  return getState().owned.includes(id);
}

export function buyItem(id: string): BuyResult {
  const item = CATALOG_BY_ID.get(id);
  if (!item) return { ok: false, reason: 'unknown' };
  const state = getState();
  if (state.owned.includes(id)) return { ok: false, reason: 'owned' };
  if (!spendCoins(item.price)) return { ok: false, reason: 'insufficient' };
  state.owned.push(id);
  state.lifetime.purchases += 1;
  emit('shop:changed', undefined);
  checkAchievements();
  saveGame();
  return { ok: true, item };
}

export function equipTheme(themeId: string | null): boolean {
  if (themeId === null || themeId === DEFAULT_THEME_ID) {
    setBackground(null);
    return true;
  }
  if (!isThemeId(themeId)) return false;
  const itemId = themeItemId(themeId);
  if (!itemId || !isOwned(itemId)) return false;
  setBackground(themeId);
  return true;
}

export function equippedTheme(): string {
  const active = getState().background;
  return active && isThemeId(active) ? active : DEFAULT_THEME_ID;
}
