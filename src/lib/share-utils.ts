export function getWhatsAppReservationUrl(phone: string | null | undefined, restaurantName: string, city: string) {
  const message = `Hi! I found ${restaurantName} on CityBites. I'd like to check table availability in ${city}. Could you please help?`;
  const digits = (phone || "").replace(/\D/g, "");
  const internationalNumber = !digits
    ? ""
    : digits.startsWith("00")
      ? digits.slice(2)
      : digits.startsWith("0")
        ? `92${digits.slice(1)}`
        : digits;
  return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(message)}`;
}