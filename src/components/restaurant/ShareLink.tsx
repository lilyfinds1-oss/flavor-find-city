import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

export function ShareLink({
  title,
  text,
  path,
  variant = "button",
}: {
  title: string;
  text: string;
  path: string;
  variant?: "icon" | "button";
}) {
  const [copied, setCopied] = useState(false);
  const url = new URL(path, window.location.origin).toString();
  const shareText = `${text}\n${url}`;

  const shareNative = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") toast.error("Unable to share this link");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy the link");
    }
  };

  const shareWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank", "noopener,noreferrer");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant={variant === "icon" ? "outline" : "outline"} size={variant === "icon" ? "icon" : "sm"} aria-label={`Share ${title}`} className={variant === "button" ? "gap-2" : ""}>
          <Share2 className="h-4 w-4" />
          {variant === "button" && <span>Share</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {typeof navigator !== "undefined" && !!navigator.share && (
          <DropdownMenuItem onSelect={(event) => { event.preventDefault(); void shareNative(); }} className="gap-2">
            <Share2 className="h-4 w-4" /> Share…
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={(event) => { event.preventDefault(); void copyLink(); }} className="gap-2">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy link"}
        </DropdownMenuItem>
          <DropdownMenuItem onSelect={(event) => { event.preventDefault(); shareWhatsApp(); }} className="gap-2">
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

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