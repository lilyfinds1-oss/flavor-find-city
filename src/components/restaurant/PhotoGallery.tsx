import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Camera, ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PhotoGalleryProps {
  photos: string[];
  restaurantName: string;
}

export function PhotoGallery({ photos, restaurantName }: PhotoGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const thumbnailRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    setZoomed(false);
  }, []);
  const next = useCallback(() => {
    setCurrentIndex((index) => (index + 1) % photos.length);
    setZoomed(false);
  }, [photos.length]);
  const prev = useCallback(() => {
    setCurrentIndex((index) => (index - 1 + photos.length) % photos.length);
    setZoomed(false);
  }, [photos.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        prev();
      } else if (event.key === "+") {
        setZoomed(true);
      } else if (event.key === "-") {
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, next, prev, closeLightbox]);

  useEffect(() => {
    if (lightboxOpen) thumbnailRefs.current[currentIndex]?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [currentIndex, lightboxOpen]);

  if (!photos || photos.length === 0) return null;

  const openLightbox = (index: number) => {
    setCurrentIndex(index);
    setZoomed(false);
    setLightboxOpen(true);
  };

  return (
    <div>
      <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-semibold sm:mb-3 sm:text-xl">
        <Camera className="h-4 w-4 text-primary sm:h-5 sm:w-5" /> Photos ({photos.length})
      </h2>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.slice(0, 8).map((photo, index) => (
          <button
            key={`${photo}-${index}`}
            type="button"
            onClick={() => openLightbox(index)}
            aria-label={`View ${restaurantName} photo ${index + 1}`}
            className={cn(
              "group relative aspect-square overflow-hidden rounded-xl border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              index === 0 && "col-span-2 row-span-2",
            )}
          >
            <img src={photo} alt={`${restaurantName} photo ${index + 1}`} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
            <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
            {index === 7 && photos.length > 8 && <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-display text-lg font-bold text-white">+{photos.length - 8}</span>}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/95 p-3 text-white backdrop-blur-md sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`${restaurantName} photo gallery`}
            onClick={closeLightbox}
          >
            <div className="absolute left-4 top-4 right-16 truncate text-sm font-medium text-white/75 sm:left-6 sm:top-5">{restaurantName} <span className="ml-2 text-white/45">{currentIndex + 1} / {photos.length}</span></div>
            <Button ref={closeButtonRef} type="button" variant="ghost" size="icon" aria-label="Close photo gallery" className="absolute right-3 top-3 z-20 text-white hover:bg-white/10 hover:text-white sm:right-5 sm:top-4" onClick={(event) => { event.stopPropagation(); closeLightbox(); }}>
              <X className="h-6 w-6" />
            </Button>

            {photos.length > 1 && (
              <>
                <Button type="button" variant="ghost" size="icon" aria-label="Previous photo" className="absolute left-2 top-1/2 z-20 h-11 w-11 -translate-y-1/2 rounded-full bg-black/30 text-white hover:bg-white/15 hover:text-white sm:left-6" onClick={(event) => { event.stopPropagation(); prev(); }}>
                  <ChevronLeft className="h-7 w-7" />
                </Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Next photo" className="absolute right-2 top-1/2 z-20 h-11 w-11 -translate-y-1/2 rounded-full bg-black/30 text-white hover:bg-white/15 hover:text-white sm:right-6" onClick={(event) => { event.stopPropagation(); next(); }}>
                  <ChevronRight className="h-7 w-7" />
                </Button>
              </>
            )}

            <div
              className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-11 pb-3 pt-10 sm:px-16 sm:pb-4 sm:pt-12"
              onClick={(event) => event.stopPropagation()}
              onTouchStart={(event) => { pointerStartX.current = event.touches[0]?.clientX ?? null; }}
              onTouchEnd={(event) => {
                if (pointerStartX.current === null) return;
                const delta = event.changedTouches[0]?.clientX - pointerStartX.current;
                if (delta > 50) prev();
                if (delta < -50) next();
                pointerStartX.current = null;
              }}
            >
              <motion.img
                key={`${currentIndex}-${photos[currentIndex]}`}
                initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.985 }}
                animate={{ opacity: 1, scale: zoomed ? 1.8 : 1 }}
                transition={{ duration: reduceMotion ? 0 : 0.22 }}
                src={photos[currentIndex]}
                alt={`${restaurantName} photo ${currentIndex + 1}`}
                className={cn("max-h-full max-w-full rounded-xl object-contain shadow-2xl transition-[cursor]", zoomed ? "cursor-zoom-out" : "cursor-zoom-in")}
                onClick={() => setZoomed((value) => !value)}
              />
            </div>

            <div className="flex w-full max-w-3xl items-center gap-2 pb-[env(safe-area-inset-bottom)]">
              <Button type="button" variant="ghost" size="icon" aria-label={zoomed ? "Zoom out" : "Zoom in"} className="h-9 w-9 shrink-0 text-white/80 hover:bg-white/10 hover:text-white" onClick={(event) => { event.stopPropagation(); setZoomed((value) => !value); }}>
                {zoomed ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </Button>
              <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 scrollbar-none" aria-label="Photo thumbnails">
                {photos.map((photo, index) => (
                  <button
                    key={`thumb-${photo}-${index}`}
                    ref={(element) => { thumbnailRefs.current[index] = element; }}
                    type="button"
                    aria-label={`Show photo ${index + 1}`}
                    aria-current={index === currentIndex}
                    onClick={(event) => { event.stopPropagation(); setCurrentIndex(index); setZoomed(false); }}
                    className={cn("h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity sm:h-14 sm:w-14", index === currentIndex ? "border-primary opacity-100" : "border-white/10 opacity-55 hover:opacity-90")}
                  >
                    <img src={photo} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}