// The true facts behind the badges on product cards.
const DAY = 864e5;

// Works out what to remember when a price changes. An old price only counts when it stood for at least a week,
// so nobody can raise a price for a day to make the next one look cheap.
export function priceChange(product, price, now = new Date()) {
  if (price === product.price) return {};
  const stood = now - new Date(product.priceSince || product.createdAt) >= 7 * DAY;
  const old = stood ? { wasPrice: product.price, cutAt: now } : { wasPrice: product.wasPrice, cutAt: product.cutAt };
  return { priceSince: now, ...(old.wasPrice > price ? old : { wasPrice: null, cutAt: null }) };
}

// What buyers are told: the old price for thirty days, when it was at least 2% higher,
// and "popular" when five different visitors asked shops about the product within two weeks.
export const buyerFacts = ({ price, wasPrice, cutAt, asked, askedAt }, now = Date.now()) => ({
  ...(wasPrice * 0.98 >= price && now - new Date(cutAt) < 30 * DAY && { wasPrice }),
  ...(asked >= 5 && now - new Date(askedAt) < 14 * DAY && { popular: true }),
});
