import { describe, expect, it } from "vitest";
import { matchesRouletteBudget, matchesRouletteMood } from "./roulette-utils";

describe("Food Roulette filters", () => {
  const bbq = { name: "Smoky House", cuisines: ["bbq"], price_range: "$$" };
  const biryani = { name: "Karachi Kitchen", cuisines: ["desi"], signature_dishes: ["Chicken Biryani"], price_range: "$$$" };

  it("matches desi BBQ by cuisine", () => {
    expect(matchesRouletteMood(bbq, "Desi BBQ")).toBe(true);
  });

  it("matches biryani by a listed dish, without treating every desi restaurant as biryani", () => {
    expect(matchesRouletteMood(biryani, "Biryani")).toBe(true);
    expect(matchesRouletteMood(bbq, "Biryani")).toBe(false);
  });

  it("matches the selected budget range", () => {
    expect(matchesRouletteBudget(bbq, "$$")).toBe(true);
    expect(matchesRouletteBudget(bbq, "$")).toBe(false);
    expect(matchesRouletteBudget(biryani, "$$$+")).toBe(true);
  });
});