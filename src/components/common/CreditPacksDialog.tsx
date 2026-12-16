"use client";

import { CheckCircle2, Sparkles, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CREDIT_PACKS } from "@/lib/credit-wallet";
import { cn } from "@/lib/utils";

interface CreditPacksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: number;
}

export function CreditPacksDialog({
  open,
  onOpenChange,
  balance,
}: CreditPacksDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl p-5 sm:p-7">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-sans text-xl font-bold sm:text-2xl">
            <Wallet className="h-5 w-5 text-rose-500" />
            Studio Wallet &amp; Credit Packs
          </DialogTitle>
          <DialogDescription>
            Upload unlimited photos and share galleries for free. Credits are
            deducted <strong className="text-foreground">only when a client completes Final Submit</strong>{" "}
            — based strictly on the number of selected photos.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300/80 bg-emerald-50/75 px-4 py-3 text-sm dark:border-emerald-800/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-medium text-emerald-900/85 dark:text-emerald-200">
              Available Wallet Balance:
            </span>
          </div>
          <span className="font-sans text-base font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
            {balance.toLocaleString("en-IN")} Selected Photo Credits
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
          {CREDIT_PACKS.map((pack) => {
            const isPopular = Boolean(pack.badge);
            return (
              <div
                key={pack.id}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border p-4 transition-all",
                  isPopular
                    ? "border-rose-400 bg-rose-50/70 shadow-sm ring-1 ring-rose-300/70 dark:border-rose-500/60 dark:bg-rose-950/25"
                    : "border-border bg-card"
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-sans text-sm font-bold text-foreground">
                      {pack.name}
                    </h3>
                    {pack.badge ? (
                      <Badge variant="warning" className="text-[10px]">
                        {pack.badge}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-2 font-sans text-2xl font-bold tracking-tight text-foreground">
                    ₹{pack.priceInr.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
                    {pack.credits.toLocaleString("en-IN")} Selected Photo Credits
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    ({pack.perPhotoRate})
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    {pack.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Unlimited free uploads • Never expires</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
          <span>
            To recharge your studio wallet, contact Super Admin via{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 text-foreground">
              /admin
            </code>{" "}
            after UPI payment.
          </span>
          <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
