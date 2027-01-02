import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

import { PricingCards } from "@/features/billing/components/PricingCards"

/**
 * The full ceník for a signed-in trainer (#394), opened from the Tarif card in
 * Účet: a bottom sheet on mobile, a dialog from md up.
 */
export function PricingDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full md:w-auto"
        >
          Zobrazit ceník
        </Button>
      </DialogTrigger>
      <DialogContent className="top-auto bottom-0 max-h-[95svh] max-w-full translate-y-0 gap-4 overflow-y-auto rounded-t-sheet rounded-b-none px-gutter pt-6 pb-8 md:top-1/2 md:bottom-auto md:max-w-2xl md:-translate-y-1/2 md:rounded-sheet">
        <DialogHeader>
          <DialogTitle className="text-section font-extrabold">Ceník</DialogTitle>
          <DialogDescription>
            Psovod platí 0 Kč. Trenér platí jen za klienty, se kterými v daném měsíci opravdu
            pracuje.
          </DialogDescription>
        </DialogHeader>
        <PricingCards onError="retry" />
      </DialogContent>
    </Dialog>
  )
}
