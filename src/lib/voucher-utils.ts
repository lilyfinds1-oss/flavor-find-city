export type VoucherStatus = "active" | "used" | "expired";

export interface VoucherStatusInput {
  usedAt?: string | null;
  expiresAt: string | null;
}

export function getVoucherCode(id: string) {
  return `CB-${id.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
}

export function getVoucherStatus(
  voucher: VoucherStatusInput,
  now = Date.now(),
): VoucherStatus {
  if (voucher.usedAt) return "used";
  if (voucher.expiresAt && new Date(voucher.expiresAt).getTime() < now) return "expired";
  return "active";
}