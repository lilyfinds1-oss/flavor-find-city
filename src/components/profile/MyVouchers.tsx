import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Clock3, Copy, MapPin, QrCode, Ticket } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { getVoucherCode, getVoucherStatus, type VoucherStatus } from "@/lib/voucher-utils";

interface RedemptionRow {
  id: string;
  redeemed_at: string | null;
  used_at: string | null;
  xp_spent: number | null;
  deal: {
    title: string;
    description: string | null;
    terms: string | null;
    expires_at: string | null;
    restaurant: { name: string; slug: string; address: string } | null;
  } | null;
}

export interface VoucherDisplayData {
  id: string;
  dealTitle: string;
  restaurantName: string;
  address: string | null;
  terms: string | null;
  expiresAt: string | null;
  redeemedAt: string | null;
  usedAt?: string | null;
}

function getVoucherLink(id: string) {
  const url = new URL("/profile", window.location.origin);
  url.searchParams.set("voucher", id);
  url.hash = "vouchers";
  return url.toString();
}

export function VoucherPassDialog({
  voucher,
  open,
  onOpenChange,
}: {
  voucher: VoucherDisplayData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const code = voucher ? getVoucherCode(voucher.id) : "";

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Voucher code copied");
    } catch {
      toast.error("Could not copy the voucher code");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        {voucher && (
          <>
            <div className="border-b border-border bg-gradient-to-r from-primary/10 via-accent/10 to-success/10 px-6 py-5">
              <DialogHeader>
                <div className="mb-2 flex items-center gap-2 text-primary">
                  <Ticket className="h-5 w-5" />
                  <span className="text-sm font-semibold">CityBites voucher</span>
                </div>
                <DialogTitle className="pr-6 font-display text-xl">{voucher.dealTitle}</DialogTitle>
                <DialogDescription>{voucher.restaurantName}</DialogDescription>
              </DialogHeader>
            </div>
            <div className="space-y-4 p-6">
              <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-4">
                <QRCodeSVG
                  value={getVoucherLink(voucher.id)}
                  size={168}
                  level="M"
                  includeMargin
                  bgColor="hsl(var(--card))"
                  fgColor="hsl(var(--foreground))"
                  aria-label={`QR code for voucher ${code}`}
                />
                <div className="text-center">
                  <p className="font-mono text-lg font-bold tracking-wider">{code}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Show this pass to restaurant staff</p>
                </div>
                <Button variant="outline" size="sm" className="gap-2" onClick={copyCode}>
                  <Copy className="h-4 w-4" /> Copy code
                </Button>
              </div>
              {voucher.address && (
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {voucher.address}
                </p>
              )}
              {voucher.terms && <p className="text-sm text-muted-foreground">{voucher.terms}</p>}
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                {voucher.expiresAt
                  ? `Valid until ${new Date(voucher.expiresAt).toLocaleDateString()}`
                  : "Check the offer terms for validity"}
              </p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function MyVouchers() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<VoucherStatus>("active");
  const [selectedVoucher, setSelectedVoucher] = useState<VoucherDisplayData | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["my-vouchers", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("deal_redemptions")
        .select(`
          id, redeemed_at, used_at, xp_spent,
          deal:deals!deal_redemptions_deal_id_fkey (
            title, description, terms, expires_at,
            restaurant:restaurants!deals_restaurant_id_fkey (name, slug, address)
          )
        `)
        .eq("user_id", user.id)
        .order("redeemed_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as RedemptionRow[];
    },
  });

  const vouchers = rows.flatMap((row) => row.deal ? [{
    id: row.id,
    dealTitle: row.deal.title,
    restaurantName: row.deal.restaurant?.name || "Restaurant",
    address: row.deal.restaurant?.address || null,
    terms: row.deal.terms || row.deal.description,
    expiresAt: row.deal.expires_at,
    redeemedAt: row.redeemed_at,
    usedAt: row.used_at,
  }] : []);
  const counts = {
    active: vouchers.filter((voucher) => getVoucherStatus(voucher) === "active").length,
    used: vouchers.filter((voucher) => getVoucherStatus(voucher) === "used").length,
    expired: vouchers.filter((voucher) => getVoucherStatus(voucher) === "expired").length,
  };
  const visibleVouchers = vouchers.filter((voucher) => getVoucherStatus(voucher) === filter);

  useEffect(() => {
    const voucherId = searchParams.get("voucher");
    if (!voucherId || !rows.length) return;
    const row = rows.find((item) => item.id === voucherId);
    if (!row?.deal) return;
    setSelectedVoucher({
      id: row.id,
      dealTitle: row.deal.title,
      restaurantName: row.deal.restaurant?.name || "Restaurant",
      address: row.deal.restaurant?.address || null,
      terms: row.deal.terms || row.deal.description,
      expiresAt: row.deal.expires_at,
      redeemedAt: row.redeemed_at,
      usedAt: row.used_at,
    });
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("voucher");
    setSearchParams(nextParams, { replace: true });
  }, [rows, searchParams, setSearchParams]);

  return (
    <section id="vouchers" className="md:col-span-3 scroll-mt-24">
      <Card>
        <CardHeader className="pb-3 sm:pb-5">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Ticket className="h-5 w-5 text-primary" /> My Vouchers ({vouchers.length})
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">Your redeemed restaurant offers, ready to show when you visit.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter vouchers">
            {(["active", "used", "expired"] as const).map((status) => (
              <Button
                key={status}
                size="sm"
                variant={filter === status ? "default" : "outline"}
                onClick={() => setFilter(status)}
                aria-pressed={filter === status}
                className="capitalize"
              >
                {status} <span className="ml-1 opacity-70">{counts[status]}</span>
              </Button>
            ))}
          </div>

          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[0, 1].map((item) => <div key={item} className="h-28 animate-pulse rounded-lg bg-muted" />)}
            </div>
          ) : visibleVouchers.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {visibleVouchers.map((voucher) => {
                const status = getVoucherStatus(voucher);
                return (
                  <button
                    key={voucher.id}
                    type="button"
                    onClick={() => setSelectedVoucher(voucher)}
                    className="group flex min-w-0 items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/50 hover:bg-muted/40"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-105">
                      <QrCode className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="truncate font-semibold">{voucher.dealTitle}</span>
                        <Badge variant={status === "active" ? "default" : "secondary"} className="shrink-0 capitalize">{status}</Badge>
                      </span>
                      <span className="mt-1 block truncate text-sm text-muted-foreground">{voucher.restaurantName}</span>
                      <span className="mt-1 block font-mono text-xs text-primary">{getVoucherCode(voucher.id)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
              <Ticket className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No {filter} vouchers yet.</p>
              {filter === "active" && <Button asChild variant="link" size="sm" className="mt-1"><Link to="/deals">Browse deals</Link></Button>}
            </div>
          )}
        </CardContent>
      </Card>
      <VoucherPassDialog
        voucher={selectedVoucher}
        open={!!selectedVoucher}
        onOpenChange={(open) => { if (!open) setSelectedVoucher(null); }}
      />
    </section>
  );
}