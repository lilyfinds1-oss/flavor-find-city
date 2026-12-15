import { describe, expect, it } from "vitest";
import { getVoucherCode, getVoucherStatus } from "./voucher-utils";

describe("voucher status", () => {
  const now = new Date("2026-12-13T12:00:00.000Z").getTime();

  it("marks an unexpired unused voucher active", () => {
    expect(getVoucherStatus({ usedAt: null, expiresAt: "2026-12-14T12:00:00.000Z" }, now)).toBe("active");
  });

  it("marks a used voucher as used even when its expiry date has passed", () => {
    expect(getVoucherStatus({ usedAt: "2026-12-12T12:00:00.000Z", expiresAt: "2026-12-11T12:00:00.000Z" }, now)).toBe("used");
  });

  it("marks an unused voucher expired after its expiry date", () => {
    expect(getVoucherStatus({ usedAt: null, expiresAt: "2026-12-12T12:00:00.000Z" }, now)).toBe("expired");
  });
});

describe("voucher code", () => {
  it("formats a stable 12-character redemption code", () => {
    expect(getVoucherCode("abcdef12-3456-7890-abcd-ef1234567890")).toBe("CB-ABCDEF123456");
  });
});