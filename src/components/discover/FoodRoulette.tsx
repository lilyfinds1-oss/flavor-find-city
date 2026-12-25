import { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChefHat, Compass, MapPin, RotateCw, Sparkles, Star } from "lucide-react";
import { useRestaurants, type Restaurant } from "@/hooks/useRestaurants";
import { useCity } from "@/contexts/CityContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const MOODS = [
  { label: "Anything", emoji: "🎲", matches: [] },
  { label: "Desi BBQ", emoji: "🔥", matches: ["desi", "bbq"] },
  { label: "Biryani", emoji: "🍛", matches: ["desi", "indian", "middle_eastern"] },
  { label: "Fast food", emoji: "🍔", matches: ["fast_food", "burger", "pizza"] },
  { label: "Cafe & chai", emoji: "☕", matches: ["cafe", "bakery"] },
  { label: "Late night", emoji: "🌙", matches: ["fast_food", "pizza", "burger", "bbq", "cafe"] },
] as const;

const BUDGETS = [
  { label: "Any budget", value: "" },
  { label: "Under Rs. 1,000", value: "$" },
  { label: "Rs. 1,000–2,500", value: "$$" },
  { label: "Rs. 2,500+", value: "$$$+" },
] as const;

const WHEEL_TOKENS = ["primary", "accent", "ai-pulse", "success", "trending", "primary-glow", "amber", "sage"];

function matchesBudget(restaurant: Restaurant, budget: string) {
  if (!budget) return true;
  if (budget === "$$$+") return restaurant.price_range === "$$$" || restaurant.price_range === "$$$$";
  return restaurant.price_range === budget;
}

function matchesMood(restaurant: Restaurant, moodLabel: string) {
  const mood = MOODS.find((option) => option.label === moodLabel);
  if (!mood || mood.matches.length === 0) return true;
  const searchText = [restaurant.name, restaurant.description, restaurant.ambience, ...(restaurant.tags || []), ...(restaurant.signature_dishes || [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/_/g, " ");
  const cuisines = (restaurant.cuisines || []).map((cuisine) => cuisine.toLowerCase());
  return mood.matches.some((match) => cuisines.includes(match) || searchText.includes(match.replace(/_/g, " ")) || searchText.includes(match));
}

export function FoodRoulette() {
  const { city } = useCity();
  const { data: restaurants = [], isLoading } = useRestaurants({ limit: 100, sortBy: "ranking" });
  const reduceMotion = useReducedMotion();
  const [mood, setMood] = useState<string>(MOODS[0].label);
  const [budget, setBudget] = useState<string>(BUDGETS[0].value);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<Restaurant | null>(null);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (finishTimer.current) clearTimeout(finishTimer.current);
  }, []);

  const matches = useMemo(
    () => restaurants.filter((restaurant) => matchesMood(restaurant, mood) && matchesBudget(restaurant, budget)),
    [restaurants, mood, budget],
  );
  const wheelItems = matches.slice(0, 8);
  const segmentAngle = 360 / Math.max(wheelItems.length, 1);
  const wheelBackground = wheelItems.length
    ? `conic-gradient(${wheelItems.map((_, index) => {
      const start = index * segmentAngle;
      const end = (index + 1) * segmentAngle;
      const token = WHEEL_TOKENS[index % WHEEL_TOKENS.length];
      return `hsl(var(--${token}) / 0.78) ${start}deg ${end}deg`;
    }).join(", ")})`
    : "conic-gradient(hsl(var(--muted)) 0deg 360deg)";

  const spin = () => {
    if (!wheelItems.length || isSpinning) return;
    const winnerIndex = Math.floor(Math.random() * wheelItems.length);
    const nextRotation = rotation + 360 * (reduceMotion ? 1 : 7) - (winnerIndex + 0.5) * segmentAngle;
    setWinner(null);
    setIsSpinning(true);
    setRotation(nextRotation);
    finishTimer.current = setTimeout(() => {
      setWinner(wheelItems[winnerIndex]);
      setIsSpinning(false);
      if (!reduceMotion) {
        confetti({ particleCount: 52, spread: 64, origin: { y: 0.68 }, colors: ["#ff7043", "#ffc83d", "#a979ff", "#47d7ac"] });
      }
    }, reduceMotion ? 180 : 4700);
  };

  const directions = winner
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${winner.name} ${winner.address}`)}`
    : undefined;

  return (
    <section className="relative overflow-hidden border-y border-border/50 bg-gradient-to-br from-card via-background to-primary/5 py-12 sm:py-16">
      <div className="pointer-events-none absolute -left-24 top-4 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
      <div className="container relative grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        <div>
          <Badge className="mb-4 gap-1.5 border-primary/20 bg-primary/10 text-primary hover:bg-primary/10">
            <Sparkles className="h-3.5 w-3.5" /> The dinner decision, solved
          </Badge>
          <h2 className="max-w-xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Aaj kya khayein? <span className="gradient-text">Let fate pick.</span>
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            Pick a craving and a budget. We’ll spin up a well-loved spot in {city?.name || "your city"}.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">What sounds good?</p>
              <div className="flex flex-wrap gap-2">
                {MOODS.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={mood === option.label}
                    onClick={() => { setMood(option.label); setWinner(null); }}
                    className={cn(
                      "rounded-full border px-3 py-2 text-xs font-medium transition-all hover:-translate-y-0.5 sm:text-sm",
                      mood === option.label
                        ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/20"
                        : "border-border bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    <span aria-hidden="true">{option.emoji}</span> {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your budget</p>
              <div className="flex flex-wrap gap-2">
                {BUDGETS.map((option) => (
                  <button
                    key={option.value || "any"}
                    type="button"
                    aria-pressed={budget === option.value}
                    onClick={() => { setBudget(option.value); setWinner(null); }}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs transition-colors sm:text-sm",
                      budget === option.value
                        ? "border-accent/60 bg-accent/10 text-foreground"
                        : "border-border/70 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground" aria-live="polite">
            {isLoading ? "Finding places in your city…" : `${matches.length} ${matches.length === 1 ? "spot" : "spots"} match your picks`}
          </p>
        </div>

        <div className="flex flex-col items-center justify-center gap-5">
          <div className="relative flex h-[280px] w-[280px] items-center justify-center sm:h-[320px] sm:w-[320px]">
            <div className="absolute inset-2 rounded-full bg-primary/10 blur-xl" />
            <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 border-x-[11px] border-t-[19px] border-x-transparent border-t-primary drop-shadow-md" />
            <motion.div
              role="img"
              aria-label="Food roulette wheel"
              className="relative flex h-full w-full items-center justify-center rounded-full border-[9px] border-card shadow-[0_20px_70px_hsl(var(--primary)/0.2)] ring-1 ring-border"
              style={{ background: wheelBackground }}
              animate={{ rotate: rotation }}
              transition={{ duration: reduceMotion ? 0.18 : 4.7, ease: [0.12, 0.68, 0.16, 1] }}
            >
              {wheelItems.map((restaurant, index) => {
                const angle = (index + 0.5) * segmentAngle;
                return (
                  <span
                    key={restaurant.id}
                    className="absolute left-1/2 top-1/2 z-10 w-24 -translate-x-1/2 -translate-y-1/2 overflow-hidden text-ellipsis whitespace-nowrap text-center text-[10px] font-bold text-white drop-shadow [text-shadow:0_1px_4px_rgb(0_0_0/0.8)] sm:w-28 sm:text-xs"
                    style={{ transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-${wheelItems.length > 4 ? 104 : 82}px)` }}
                    title={restaurant.name}
                  >
                    {restaurant.name}
                  </span>
                );
              })}
              <div className="z-10 flex h-16 w-16 items-center justify-center rounded-full border-4 border-card bg-background shadow-lg sm:h-20 sm:w-20">
                <ChefHat className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
              </div>
            </motion.div>
          </div>

          <Button
            size="lg"
            variant="hero"
            className="min-w-48 gap-2 rounded-full px-7 shadow-lg shadow-primary/20"
            onClick={spin}
            disabled={isLoading || matches.length === 0 || isSpinning}
          >
            <RotateCw className={cn("h-4 w-4", isSpinning && "animate-spin")} />
            {isSpinning ? "Finding your next bite…" : winner ? "Spin again" : "Spin the wheel"}
          </Button>

          <AnimatePresence mode="wait">
            {winner && (
              <motion.div
                key={winner.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                className="w-full max-w-md overflow-hidden rounded-2xl border border-primary/25 bg-card/90 shadow-xl shadow-primary/10 backdrop-blur"
              >
                <div className="flex items-center gap-3 p-4">
                  {winner.cover_image ? (
                    <img src={winner.cover_image} alt="" className="h-16 w-16 rounded-xl object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10 text-primary"><Compass className="h-7 w-7" /></div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">Tonight’s pick</p>
                    <p className="truncate font-display text-lg font-bold">{winner.name}</p>
                    <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" /> {winner.neighborhood || winner.city} · {winner.price_range}
                      {Number(winner.average_rating) > 0 && <><Star className="ml-1 h-3 w-3 fill-amber text-amber" /> {Number(winner.average_rating).toFixed(1)}</>}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 border-t border-border/70 p-3">
                  <Button asChild size="sm" className="flex-1 gap-1.5">
                    <Link to={`/restaurant/${winner.slug}`}>See the spot <ArrowUpRight className="h-3.5 w-3.5" /></Link>
                  </Button>
                  {directions && <Button asChild variant="outline" size="sm" className="gap-1.5"><a href={directions} target="_blank" rel="noreferrer"><MapPin className="h-3.5 w-3.5" /> Directions</a></Button>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {!isLoading && matches.length === 0 && (
            <p className="max-w-sm text-center text-sm text-muted-foreground">No spots match those picks in {city?.name || "this city"}. Try another craving or budget.</p>
          )}
        </div>
      </div>
    </section>
  );
}