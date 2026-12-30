import type { StatId } from './stats';

export type FoodKind = 'comida' | 'bebida' | 'dulce' | 'medicina';

export interface FoodKindDef {
  label: string;
  fillStat?: StatId;
  heal?: number;
  drink?: boolean;
  nearFullRefuse?: boolean;
}

export interface Food {
  id: string;
  name: string;
  kind: FoodKind;
  hunger: number;
  thirst: number;
  happiness: number;
}

type FoodRow = readonly [id: string, name: string, kind: FoodKind, hunger: number, thirst: number, happiness: number];

export const FOOD_KINDS: FoodKind[] = ['comida', 'bebida', 'dulce', 'medicina'];

export const KIND_DEFS: Record<FoodKind, FoodKindDef> = {
  comida: { label: 'Comida', fillStat: 'hambre', nearFullRefuse: true },
  bebida: { label: 'Bebidas', fillStat: 'sed', drink: true, nearFullRefuse: true },
  dulce: { label: 'Dulces', fillStat: 'hambre', nearFullRefuse: true },
  medicina: { label: 'Medicina', fillStat: 'salud', heal: 22 },
};

export const KIND_LABELS: Record<FoodKind, string> = {
  comida: KIND_DEFS.comida.label,
  bebida: KIND_DEFS.bebida.label,
  dulce: KIND_DEFS.dulce.label,
  medicina: KIND_DEFS.medicina.label,
};

const TABLE: readonly FoodRow[] = [
  ['agua', 'Agua', 'bebida', 0, 18, 4],
  ['medicina', 'Medicina', 'medicina', 0, 0, 0],
  ['alcachofa', 'Alcachofa', 'comida', 11, 4, 3],
  ['brocoli', 'Brócoli', 'comida', 11, 4, 3],
  ['cerezas', 'Cerezas', 'comida', 10, 4, 3],
  ['chabacano', 'Chabacano', 'comida', 10, 4, 3],
  ['chile', 'Chile', 'comida', 8, 0, 3],
  ['col', 'Col', 'comida', 11, 4, 3],
  ['elote', 'Elote', 'comida', 13, 4, 3],
  ['frambuesa', 'Frambuesa', 'comida', 10, 4, 3],
  ['fresa', 'Fresa', 'comida', 10, 4, 3],
  ['higo', 'Higo', 'comida', 10, 4, 3],
  ['jitomate', 'Jitomate', 'comida', 10, 4, 3],
  ['kiwi', 'Kiwi', 'comida', 10, 4, 3],
  ['mango', 'Mango', 'comida', 10, 4, 3],
  ['manzana', 'Manzana', 'comida', 10, 4, 3],
  ['naranja', 'Naranja', 'comida', 10, 4, 3],
  ['pepino', 'Pepino', 'comida', 10, 4, 3],
  ['pera', 'Pera', 'comida', 10, 4, 3],
  ['piña', 'Piña', 'comida', 10, 4, 3],
  ['platano', 'Plátano', 'comida', 10, 4, 3],
  ['sandia', 'Sandía', 'comida', 10, 4, 3],
  ['zanahoria', 'Zanahoria', 'comida', 11, 4, 3],
  ['coca_cola', 'Refresco de Cola', 'bebida', 2, 11, 4],
  ['jugo_de_frambuesa', 'Jugo de Frambuesa', 'bebida', 2, 14, 4],
  ['jugo_de_fresa', 'Jugo de Fresa', 'bebida', 2, 14, 4],
  ['jugo_de_manzana', 'Jugo de Manzana', 'bebida', 2, 14, 4],
  ['jugo_de_mora', 'Jugo de Mora', 'bebida', 2, 14, 4],
  ['jugo_de_naranja', 'Jugo de Naranja', 'bebida', 2, 14, 4],
  ['limonada', 'Limonada', 'bebida', 2, 14, 4],
  ['refresco', 'Refresco', 'bebida', 2, 11, 4],
  ['te_helado', 'Té Helado', 'bebida', 2, 13, 4],
  ['leche', 'Leche', 'comida', 8, 10, 5],
  ['leche_de_chocolate', 'Leche de Chocolate', 'comida', 10, 10, 5],
  ['malteada_de_chocolate', 'Malteada de Chocolate', 'comida', 15, 10, 5],
  ['barra_de_chocolate', 'Barra de Chocolate', 'dulce', 15, 0, 8],
  ['baston_de_dulce', 'Bastón de Caramelo', 'dulce', 12, 0, 8],
  ['bolas_de_chocolate', 'Bolas de Chocolate', 'dulce', 14, 0, 8],
  ['caramelo_de_palo', 'Caramelo de Palo', 'dulce', 12, 0, 8],
  ['cereal_azucarado', 'Cereal Azucarado', 'dulce', 14, -1, 8],
  ['cereal_de_chocolate', 'Cereal de Chocolate', 'dulce', 14, -1, 8],
  ['cereal_de_frutas', 'Cereal de Frutas', 'dulce', 14, -1, 8],
  ['chocoflan', 'Chocoflan', 'dulce', 18, -3, 8],
  ['croissant_de_chocolate', 'Croissant de Chocolate', 'dulce', 16, -2, 8],
  ['croissant_de_queso', 'Croissant de Queso', 'dulce', 16, -2, 8],
  ['cupcake_de_chocolate', 'Cupcake de Chocolate', 'dulce', 14, 0, 8],
  ['cupcake_de_fresa', 'Cupcake de Fresa', 'dulce', 14, 0, 8],
  ['cupcake_de_limon', 'Cupcake de Limón', 'dulce', 14, 0, 8],
  ['donas_de_platano', 'Dona de Plátano', 'dulce', 16, 0, 8],
  ['dona_de_chocolate', 'Dona de Chocolate', 'dulce', 16, 0, 8],
  ['dona_de_fresa', 'Dona de Fresa', 'dulce', 16, 0, 8],
  ['galleta', 'Galleta', 'dulce', 12, 0, 8],
  ['galleta_de_miel', 'Galleta de Miel', 'dulce', 12, 0, 8],
  ['galleta_salada', 'Galleta Salada', 'dulce', 12, 0, 8],
  ['gomitas_de_fruta', 'Gomitas de Fruta', 'dulce', 10, 0, 8],
  ['hotcakes', 'Hotcakes', 'dulce', 17, 0, 8],
  ['malvavisco', 'Malvavisco', 'dulce', 12, 0, 8],
  ['muñeco_de_jengibre', 'Hombre de Jengibre', 'dulce', 14, 0, 8],
  ['ositos_de_goma', 'Ositos de Goma', 'dulce', 10, 0, 8],
  ['paleta', 'Paleta', 'dulce', 12, 0, 8],
  ['pastel_de_chocolate', 'Pastel de Chocolate', 'dulce', 17, -1, 8],
  ['pastel_de_fresa', 'Pastel de Fresa', 'dulce', 17, -1, 8],
  ['pastel_de_queso', 'Pastel de Queso', 'dulce', 17, -1, 8],
  ['pretzel', 'Pretzel', 'dulce', 14, 0, 8],
  ['waffles', 'Waffles', 'dulce', 17, 0, 8],
  ['pan_con_crema_de_cacahuate', 'Pan con Crema de Cacahuate', 'dulce', 20, -2, 8],
  ['pan_con_crema_de_chocolate', 'Pan con Crema de Chocolate', 'dulce', 20, -2, 8],
  ['pan_con_mermelada_de_durazno', 'Pan con Mermelada de Durazno', 'dulce', 20, -2, 8],
  ['pan_con_mermelada_de_fresa', 'Pan con Mermelada de Fresa', 'dulce', 20, -2, 8],
  ['aros_de_cebolla', 'Aros de Cebolla', 'comida', 16, -2, 4],
  ['almejas', 'Almejas', 'comida', 16, 0, 4],
  ['calamar', 'Calamar', 'comida', 16, 0, 4],
  ['camaron', 'Camarón', 'comida', 16, 0, 4],
  ['doritos', 'Totopos', 'comida', 16, -2, 4],
  ['fideos', 'Fideos', 'comida', 16, 0, 4],
  ['hamburguesa', 'Hamburguesa', 'comida', 25, -4, 4],
  ['hotdog', 'Hotdog', 'comida', 22, -4, 4],
  ['huevo', 'Huevo', 'comida', 14, 0, 4],
  ['langosta', 'Langosta', 'comida', 20, 0, 4],
  ['mejillon', 'Mejillón', 'comida', 16, 0, 4],
  ['papas_a_la_francesa', 'Papas a la Francesa', 'comida', 16, -2, 4],
  ['papas_fritas', 'Papas Fritas', 'comida', 16, -2, 4],
  ['pierna_de_pollo', 'Pierna de Pollo', 'comida', 22, -4, 4],
  ['pizza', 'Pizza', 'comida', 25, -4, 4],
  ['pulpo', 'Pulpo', 'comida', 16, 0, 4],
  ['salchichas', 'Salchichas', 'comida', 20, -2, 4],
  ['sardina', 'Sardina', 'comida', 16, 0, 4],
  ['tocino', 'Tocino', 'comida', 20, -2, 4],
  ['sopa_de_calabaza', 'Sopa de Calabaza', 'comida', 15, 8, 4],
  ['sopa_de_pollo', 'Sopa de Pollo', 'comida', 15, 8, 4],
  ['sopa_de_ramen', 'Sopa de Ramen', 'comida', 17, 8, 4],
  ['sopa_de_verduras', 'Sopa de Verduras', 'comida', 15, 8, 4],
  ['sopa_de_wonton', 'Sopa de Wonton', 'comida', 15, 8, 4],
  ['maki_de_aguacate', 'Maki de Aguacate', 'comida', 16, 0, 4],
  ['maki_de_atun', 'Maki de Atún', 'comida', 16, 0, 4],
  ['maki_de_salmon', 'Maki de Salmón', 'comida', 16, 0, 4],
  ['sushi_de_atun', 'Sushi de Atún', 'comida', 16, 0, 4],
  ['sushi_de_camaron', 'Sushi de Camarón', 'comida', 16, 0, 4],
  ['sushi_de_pulpo', 'Sushi de Pulpo', 'comida', 16, 0, 4],
  ['sushi_de_salmon', 'Sushi de Salmón', 'comida', 16, 0, 4],
  ['temaki_california', 'Temaki California', 'comida', 16, 0, 4],
  ['temaki_de_anguila', 'Temaki de Anguila', 'comida', 16, 0, 4],
  ['temaki_de_salmon', 'Temaki de Salmón', 'comida', 16, 0, 4],
  ['helado_de_chocolate', 'Helado de Chocolate', 'dulce', 13, 8, 8],
  ['helado_de_fresa', 'Helado de Fresa', 'dulce', 13, 8, 8],
  ['helado_de_todo', 'Helado Surtido', 'dulce', 13, 8, 8],
  ['helado_de_vainilla', 'Helado de Vainilla', 'dulce', 13, 8, 8],
  ['enchiladas', 'Enchiladas', 'comida', 20, -4, 4],
  ['enmoladas', 'Enmoladas', 'comida', 22, -6, 4],
  ['pozole', 'Pozole', 'comida', 27, -8, 4],
  ['taco', 'Taco', 'comida', 25, -4, 4],
  ['torta', 'Torta', 'comida', 25, -4, 4],
];

export const FOODS: Food[] = TABLE.map(([id, name, kind, hunger, thirst, happiness]) => ({
  id,
  name,
  kind,
  hunger,
  thirst,
  happiness,
}));

export const FOODS_BY_ID: ReadonlyMap<string, Food> = new Map(FOODS.map((food) => [food.id, food]));

export function foodTexture(id: string): string {
  return `food_${id}`;
}
