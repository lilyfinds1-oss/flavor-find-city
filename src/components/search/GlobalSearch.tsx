import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { useAISearch, isNaturalLanguageQuery } from "@/hooks/useAISearch";
import { useCategories, useNeighborhoods } from "@/hooks/useRestaurants";
import { useCity } from "@/contexts/CityContext";
import { Compass, MapPin, Search, Sparkles, Star, Tag, Utensils } from "lucide-react";

interface SearchResult {
  id: string;
  name: string;
  slug: string;
  neighborhood: string | null;
  cuisines: string[] | null;
  average_rating: number | null;
  cover_image: string | null;
  aiReason?: string;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearch({ isOpen, onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [keywordResults, setKeywordResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { city } = useCity();
  const { data: categories = [] } = useCategories();
  const { data: neighborhoods = [] } = useNeighborhoods();
  const shouldUseAI = isNaturalLanguageQuery(query);
  const { data: aiResults, isLoading: aiLoading } = useAISearch(query, isOpen && shouldUseAI);

  useEffect(() => {
    if (!isOpen || !query.trim() || shouldUseAI || !city?.name) {
      setKeywordResults([]);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      const safeQuery = query.replace(/[(),.*%\\]/g, " ").trim().slice(0, 100);
      if (!safeQuery) {
        setKeywordResults([]);
        return;
      }
      setLoading(true);
      const { data, error } = await supabase
        .from("restaurants")
        .select("id, name, slug, neighborhood, cuisines, average_rating, cover_image")
        .eq("city", city.name)
        .eq("is_active", true)
        .or(`name.ilike.%${safeQuery}%,neighborhood.ilike.%${safeQuery}%,address.ilike.%${safeQuery}%`)
        .order("ranking_score", { ascending: false })
        .limit(8);

      if (!error) setKeywordResults((data || []) as SearchResult[]);
      setLoading(false);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [city?.name, isOpen, query, shouldUseAI]);

  useEffect(() => {
    if (!isOpen) setQuery("");
  }, [isOpen]);

  const restaurants: SearchResult[] = shouldUseAI
    ? (aiResults || []).map((restaurant) => ({
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      neighborhood: restaurant.neighborhood,
      cuisines: restaurant.cuisines,
      average_rating: restaurant.average_rating,
      cover_image: restaurant.cover_image,
      aiReason: restaurant.aiReason,
    }))
    : keywordResults;

  const isSearching = shouldUseAI ? aiLoading : loading;
  const handleSelect = (action: () => void) => {
    onClose();
    action();
  };
  const exploreQuery = () => navigate(`/explore?q=${encodeURIComponent(query)}`);

  return (
    <CommandDialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }} shouldFilter={!shouldUseAI}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search restaurants, areas, cuisines, deals…"
        aria-label="Search restaurants, areas, cuisines, and deals"
      />
      <CommandList className="max-h-[min(60vh,480px)]">
        {isSearching && <div className="px-4 py-6 text-center text-sm text-muted-foreground">{shouldUseAI ? "Finding places for you…" : "Searching this city…"}</div>}
        {!isSearching && query.trim() && restaurants.length === 0 && !shouldUseAI && <CommandEmpty>No matching places found.</CommandEmpty>}
        {!isSearching && query.trim() && shouldUseAI && restaurants.length === 0 && <div className="px-4 py-5 text-center text-sm text-muted-foreground">No restaurant matches yet. Try another craving.</div>}

        {restaurants.length > 0 && (
          <CommandGroup heading={shouldUseAI ? "AI-picked restaurants" : `Restaurants in ${city?.name || "your city"}`}>
            {restaurants.map((restaurant) => (
              <CommandItem
                key={restaurant.id}
                value={shouldUseAI ? `restaurant ${restaurant.id}` : [restaurant.name, restaurant.neighborhood, ...(restaurant.cuisines || [])].filter(Boolean).join(" ")}
                onSelect={() => handleSelect(() => navigate(`/restaurant/${restaurant.slug}`))}
                className="gap-3"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                  {restaurant.cover_image ? <img src={restaurant.cover_image} alt="" className="h-full w-full object-cover" /> : <Utensils className="h-4 w-4 text-muted-foreground" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-medium">{restaurant.name}</span>
                    {restaurant.average_rating && Number(restaurant.average_rating) > 0 && <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground"><Star className="h-3 w-3 fill-amber text-amber" />{Number(restaurant.average_rating).toFixed(1)}</span>}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{[restaurant.neighborhood, restaurant.cuisines?.[0]?.replace(/_/g, " ")].filter(Boolean).join(" · ") || "Restaurant"}</span>
                  {restaurant.aiReason && <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-primary"><Sparkles className="h-3 w-3" />{restaurant.aiReason}</span>}
                </span>
              </CommandItem>
            ))}
            {query.trim() && !shouldUseAI && <CommandItem value={`all results ${query}`} onSelect={() => handleSelect(exploreQuery)}><Search className="mr-2 h-4 w-4" /> Search all for “{query}”</CommandItem>}
          </CommandGroup>
        )}

        <CommandSeparator />
        <CommandGroup heading="Explore by area">
          {(query ? neighborhoods.filter((area) => area.toLowerCase().includes(query.toLowerCase())) : neighborhoods).slice(0, 6).map((area) => (
            <CommandItem key={area} value={`area ${area}`} onSelect={() => handleSelect(() => navigate(`/explore?neighborhood=${encodeURIComponent(area)}`))}>
              <MapPin className="mr-2 h-4 w-4 text-primary" /> {area}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Cuisines">
          {(query ? categories.filter((category) => `${category.name} ${category.slug}`.toLowerCase().includes(query.toLowerCase())) : categories).slice(0, 8).map((category) => (
            <CommandItem key={category.slug} value={`cuisine ${category.name} ${category.slug}`} onSelect={() => handleSelect(() => navigate(`/explore?cuisine=${encodeURIComponent(category.slug)}`))}>
              <Utensils className="mr-2 h-4 w-4 text-amber" /> {category.icon} {category.name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Quick links">
          <CommandItem value="deals offers coupons" onSelect={() => handleSelect(() => navigate("/deals"))}><Tag className="mr-2 h-4 w-4 text-primary" /> Deals and vouchers</CommandItem>
          <CommandItem value="top 100 restaurants best rated" onSelect={() => handleSelect(() => navigate("/top-100"))}><Star className="mr-2 h-4 w-4 text-amber" /> Top 100 restaurants</CommandItem>
          <CommandItem value="map nearby restaurant" onSelect={() => handleSelect(() => navigate("/map"))}><Compass className="mr-2 h-4 w-4 text-primary" /> Open the map</CommandItem>
        </CommandGroup>
      </CommandList>
      <div className="flex items-center justify-between border-t px-4 py-2 text-[11px] text-muted-foreground">
        <span>{shouldUseAI && <Badge variant="secondary" className="mr-2 gap-1 text-[10px]"><Sparkles className="h-3 w-3" /> AI search</Badge>}CityBites quick search</span>
        <span><kbd className="rounded bg-muted px-1.5 py-0.5 font-mono">ESC</kbd> close</span>
      </div>
    </CommandDialog>
  );
}