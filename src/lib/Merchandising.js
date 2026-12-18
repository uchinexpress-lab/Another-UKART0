// Deterministic daily date key in Lagos (WAT) so rotation changes once every 24h
export function getLagosDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${year}-${month}-${day}`;
}

// Fast 32-bit string hash (FNV-1a style)
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Seeded PRNG (Mulberry32)
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Seeded Fisher-Yates shuffle
export function shuffleWithSeed(items, seedKey) {
  const arr = Array.isArray(items) ? [...items] : [];
  const rng = createRng(hashString(seedKey));
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Ranks items using a daily seed + optional paid-order popularity.
 * - `orderCountMap`: Map or plain object mapping itemId -> paid order count
 * - `popularityWeight`: higher = popular items stay closer to top; lower = more daily rotation
 */
export function rankDailyWithPopularity(
  items,
  {
    scope = 'default',
    getId = (item) => item?.id,
    orderCountMap = {},
    popularityWeight = 0.25,
    inStockOnly = false,
  } = {}
) {
  const list = inStockOnly
    ? (items || []).filter((item) => item?.in_stock !== false && item?.available !== false)
    : [...(items || [])];

  const dateKey = getLagosDateKey();
  const shuffled = shuffleWithSeed(list, `${dateKey}::${scope}`);

  if (!popularityWeight) return shuffled;

  const getCount = (item) => {
    const id = getId(item);
    if (!id) return 0;
    if (orderCountMap instanceof Map) return Number(orderCountMap.get(id) || 0);
    return Number(orderCountMap[id] || 0);
  };

  const maxOrders = Math.max(1, ...list.map((item) => getCount(item)));

  // Blend daily shuffled position (0..1) with normalized paid-order popularity (0..1)
  return shuffled
    .map((item, idx) => {
      const dailyScore = list.length > 1 ? 1 - idx / (list.length - 1) : 1;
      const orderScore = getCount(item) / maxOrders;
      const score = dailyScore * (1 - popularityWeight) + orderScore * popularityWeight;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
export async function fetchPaidOrderCounts(orderEntity) {
  const counts = {};
  if (!orderEntity) return counts;

  try {
    const orders = typeof orderEntity.filter === 'function'
      ? await orderEntity.filter({ payment_status: 'paid' })
      : await orderEntity.list();

    if (!Array.isArray(orders)) return counts;

    for (const order of orders) {
      if (order?.payment_status && String(order.payment_status).toLowerCase() !== 'paid') {
        continue;
      }
      const items = Array.isArray(order.items) ? order.items : [];
      for (const row of items) {
        const itemId = row?.product_id || row?.id;
        const qty = Number(row?.quantity ?? row?.qty ?? 1) || 1;
        if (itemId) {
          counts[itemId] = (counts[itemId] || 0) + qty;
        }
      }
    }
  } catch (err) {
    console.error('Failed to load paid order counts:', err);
  }

  return counts;
}
