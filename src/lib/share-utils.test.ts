import { describe, expect, it } from "vitest";
import { getWhatsAppReservationUrl } from "./share-utils";

describe("WhatsApp reservation links", () => {
  it("converts local Pakistani numbers to international format", () => {
    const url = new URL(getWhatsAppReservationUrl("0300 1234567", "Spice House", "Karachi"));
    expect(url.pathname).toBe("/923001234567");
    expect(url.searchParams.get("text")).toContain("Spice House");
    expect(url.searchParams.get("text")).toContain("Karachi");
  });

  it("does not invent a phone number when the restaurant has none", () => {
    expect(new URL(getWhatsAppReservationUrl(null, "Spice House", "Karachi")).pathname).toBe("/");
  });
});