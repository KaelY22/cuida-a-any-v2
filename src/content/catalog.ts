export type ShopCategory = 'temas' | 'ropa' | 'comida' | 'juguetes' | 'mascotas' | 'decoracion';

export type CatalogKind = 'theme' | 'outfit' | 'food' | 'toy' | 'pet' | 'decor';

export interface CatalogItem {
  id: string;
  category: ShopCategory;
  kind: CatalogKind;
  name: string;
  description: string;
  price: number;
  ref?: string;
}

export interface CategoryDef {
  id: ShopCategory;
  name: string;
  icon: string;
  empty: string;
}

const icon = (body: string): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const CATEGORY_DEFS: CategoryDef[] = [
  {
    id: 'temas',
    name: 'Temas',
    icon: icon('<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2.2-.9 2.2-1.9 0-1.3-1-1.7-1-2.9 0-1 .8-1.7 2-1.7h2.3A4.5 4.5 0 0 0 21 10c0-3.9-4-7-9-7Z"/><circle cx="7.6" cy="11" r="1"/><circle cx="10.4" cy="7.4" r="1"/><circle cx="15" cy="7.6" r="1"/>'),
    empty: 'Todavía no hay temas en venta.',
  },
  {
    id: 'ropa',
    name: 'Ropa',
    icon: icon('<path d="M12 6.2a2 2 0 1 1 2-2"/><path d="m12 6.2-8.4 6.6c-.9.7-.4 2.2.8 2.2h15.2c1.2 0 1.7-1.5.8-2.2Z"/>'),
    empty: 'Los accesorios de Any llegan pronto.',
  },
  {
    id: 'comida',
    name: 'Comida',
    icon: icon('<path d="M12 8c0-2 1.4-3.4 3.4-3.6"/><path d="M12 8c-3.9 0-6 2.9-6 6.4C6 18 8.7 20 12 20s6-2 6-5.6C18 10.9 15.9 8 12 8Z"/>'),
    empty: 'Comida premium próximamente.',
  },
  {
    id: 'juguetes',
    name: 'Juguetes',
    icon: icon('<circle cx="12" cy="12" r="8"/><path d="M4.6 9.5c4.5 1.8 10.3 1.8 14.8 0M4.6 14.5c4.5-1.8 10.3-1.8 14.8 0M12 4c-2.4 2.4-2.4 13.6 0 16M12 4c2.4 2.4 2.4 13.6 0 16"/>'),
    empty: 'Juguetes nuevos muy pronto.',
  },
  {
    id: 'mascotas',
    name: 'Mascotas',
    icon: icon('<circle cx="7" cy="9" r="1.7"/><circle cx="12" cy="6.6" r="1.7"/><circle cx="17" cy="9" r="1.7"/><path d="M7.2 15.4c0-2.4 2.1-4.4 4.8-4.4s4.8 2 4.8 4.4-2.1 3.9-4.8 3.9-4.8-1.5-4.8-3.9Z"/>'),
    empty: 'Amiguitos para Any próximamente.',
  },
  {
    id: 'decoracion',
    name: 'Decoración',
    icon: icon('<path d="M8 20h8M9.5 20v-6.5h5V20"/><path d="M12 13.5c-3 0-4.8-2-4.8-4.6S9.5 4 12 4s4.8 2.3 4.8 4.9-1.8 4.6-4.8 4.6Z"/>'),
    empty: 'Adornos para la casa próximamente.',
  },
];

export const CATALOG: CatalogItem[] = [
  {
    id: 'tema-lavanda',
    category: 'temas',
    kind: 'theme',
    ref: 'lavanda',
    name: 'Rincón lavanda',
    description: 'Una casa en tonos lavanda, violeta y rosa suave.',
    price: 120,
  },
];

export const CATALOG_BY_ID: Map<string, CatalogItem> = new Map(CATALOG.map((item) => [item.id, item]));

export function catalogForCategory(category: ShopCategory): CatalogItem[] {
  return CATALOG.filter((item) => item.category === category);
}

export function themeItemId(themeId: string): string | null {
  for (const item of CATALOG) {
    if (item.kind === 'theme' && item.ref === themeId) return item.id;
  }
  return null;
}
