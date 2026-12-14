/**
 * Flat delivery fee tiers for UKART Stock-Up Plans:
 * - ₦25,000 and below -> ₦1,500
 * - ₦25,001 to ₦50,000 -> ₦2,500
 * - ₦50,001 to ₦100,000 -> ₦4,000
 * - Above ₦100,000 -> ₦6,000
 */
export function getStockUpDeliveryFee(packagePrice) {
  const price = Number(packagePrice) || 0;
  if (price <= 25000) return 1500;
  if (price <= 50000) return 2500;
  if (price <= 100000) return 4000;
  return 6000;
}
