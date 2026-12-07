// The base postage table must be confirmed by the publisher; never invent rates.
export type RateBand = { maxGrams: number; baseCents: number };
export type ModicoRates = { bands: RateBand[]; registration_cents: number; delivery_days: number };
export const MODICO_MAX_GRAMS = 2000;

export function requiresPackageDimensions(provider: string | undefined): boolean {
  return (provider ?? 'registro-modico') !== 'registro-modico';
}

export function productShippingReady(product: {weight_g: number | null; width_mm: number | null; height_mm: number | null; length_mm: number | null}, provider: string | undefined): boolean {
  const positiveInteger = (value: number | null) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
  return positiveInteger(product.weight_g) && (!requiresPackageDimensions(provider) ||
    [product.width_mm, product.height_mm, product.length_mm].every(positiveInteger));
}

export function validModicoRates(value: unknown): ModicoRates | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const bands = data.bands;
  const fee = data.registration_cents, days = data.delivery_days;
  if (!Array.isArray(bands) || !bands.length || bands.length > 50 ||
      typeof fee !== 'number' || !Number.isInteger(fee) || fee <= 0 || fee > 10000 ||
      typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 120) return null;
  let last = 0, previousPrice = 0;
  for (const band of bands) {
    if (!band || typeof band !== 'object' || !Number.isInteger(band.maxGrams) ||
        band.maxGrams <= last || band.maxGrams > MODICO_MAX_GRAMS ||
        !Number.isInteger(band.baseCents) || band.baseCents <= 0 || band.baseCents > 100000 || band.baseCents < previousPrice) return null;
    last = band.maxGrams; previousPrice = band.baseCents;
  }
  return last === MODICO_MAX_GRAMS ? { bands, registration_cents: fee, delivery_days: days } : null;
}

export function parseModicoForm(table: unknown, fee: unknown, days: unknown): ModicoRates | null {
  const cents = (value: unknown) => typeof value === 'string' && /^\d{1,4}(?:[,.]\d{1,2})?$/.test(value.trim()) ? Math.round(Number(value.trim().replace(',', '.')) * 100) : NaN;
  if (typeof table !== 'string' || table.length > 5000 || typeof days !== 'string' || !/^\d{1,3}$/.test(days)) return null;
  const bands = table.trim().split(/\r?\n/).map(line => {
    const parts = line.split(';').map(p => p.trim());
    return {maxGrams: parts.length === 2 && /^\d{1,4}$/.test(parts[0]) ? Number(parts[0]) : NaN, baseCents: cents(parts[1])};
  });
  return validModicoRates({ bands, registration_cents: cents(fee), delivery_days: Number(days) });
}

export function modicoWeightGrams(products: { weight: number; quantity: number }[]): number | null {
  if (!products.length) return null;
  let grams = 0;
  for (const item of products) {
    const packedGrams = Math.round(item.weight * 1000);
    if (!Number.isSafeInteger(packedGrams) || packedGrams < 1 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 12) return null;
    grams += packedGrams * item.quantity;
  }
  return Number.isSafeInteger(grams) ? grams : null;
}

export function modicoPrice(rates: ModicoRates, grams: number): number | null {
  if (!Number.isInteger(grams) || grams < 1 || grams > MODICO_MAX_GRAMS) return null;
  const band = rates.bands.find(b => grams <= b.maxGrams);
  return band ? band.baseCents + rates.registration_cents : null;
}

