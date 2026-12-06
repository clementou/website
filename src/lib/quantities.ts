type Quantity = number | [number, number];
export type Ingredient = [Quantity, string, string] | [string, string];

const eighths = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];

function formatNumber(value: number, unit: string) {
  if (unit === 'lb' && !Number.isInteger(value * 8)) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
  }
  const parts = Math.round(value * 8);
  const spoon = unit === 'tsp' || unit === 'tbsp';
  if (unit !== 'g' && parts > 0 && (spoon || Math.abs(parts / 8 - value) < 0.000001)) {
    const whole = Math.floor(parts / 8);
    return (whole ? String(whole) : '') + eighths[parts % 8];
  }
  return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 }).format(value);
}

export function ingredientAmount(ingredient: Ingredient, factor = 1) {
  if (ingredient.length === 2) return ingredient[0];
  const [quantity, unit] = ingredient;
  const values = (Array.isArray(quantity) ? quantity : [quantity]).map(n => n * factor);
  const plurals: Record<string, string> = { loaf: 'loaves', pinch: 'pinches', drop: 'drops', cup: 'cups' };
  const label = values[values.length - 1] > 1 ? plurals[unit] ?? unit : unit;
  return values.map(value => formatNumber(value, unit)).join('–') + ' ' + label;
}
