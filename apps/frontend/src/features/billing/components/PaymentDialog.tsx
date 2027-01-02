import { useId, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

import type { MonthStatement, PaymentOutcome } from "@/features/billing/api/statementQueryOptions"
import { usePayPreviousMonth } from "@/features/billing/hooks/usePayPreviousMonth"
import { activeClientsLabel, monthLabel } from "@/features/billing/lib/billingLabels"
import { formatCzk } from "@/features/billing/lib/formatCzk"

const outcomes: { value: PaymentOutcome; label: string; description: string }[] = [
  { value: "success", label: "Platba projde", description: "Měsíc se označí jako zaplacený." },
  {
    value: "decline",
    label: "Banka platbu zamítne",
    description: "Měsíc zůstane nezaplacený a můžeš to zkusit znovu.",
  },
]

/**
 * Simulated payment of the last finished month (#393): the trainer chooses how
 * it ends, nothing is charged. Bottom sheet on mobile, dialog from md up.
 */
export function PaymentDialog({ statement }: { statement: MonthStatement }) {
  const [isOpen, setIsOpen] = useState(false)
  const [outcome, setOutcome] = useState<PaymentOutcome>("success")
  const [isDeclined, setIsDeclined] = useState(false)
  const idPrefix = useId()
  const pay = usePayPreviousMonth()
  const month = monthLabel(statement.month)
  const amount = formatCzk(statement.amountCzk)

  const onOpenChange = (isNextOpen: boolean) => {
    setIsOpen(isNextOpen)
    if (!isNextOpen) {
      setIsDeclined(false)
      setOutcome("success")
    }
  }

  const submit = () => {
    pay.mutate(outcome, {
      onSuccess: (result) => {
        if (result.status === "SUCCEEDED") {
          toast.success(`Tarif za ${month} je zaplacený`)
          onOpenChange(false)
        } else {
          setIsDeclined(true)
        }
      },
    })
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DialogTrigger asChild>
        <Button className="w-full md:w-auto">
          {statement.lastDeclinedAt ? `Zkusit znovu zaplatit ${amount}` : `Zaplatit ${amount}`}
        </Button>
      </DialogTrigger>
      <DialogContent className="top-auto bottom-0 max-h-[95svh] max-w-full translate-y-0 gap-4 overflow-y-auto rounded-t-sheet rounded-b-none px-gutter pt-6 pb-8 md:top-1/2 md:bottom-auto md:max-w-md md:-translate-y-1/2 md:rounded-sheet">
        <DialogHeader>
          <DialogTitle className="text-section font-extrabold">Zaplatit {month}</DialogTitle>
          <DialogDescription>
            Ukázková platba: žádné peníze se nestrhnou. Vyber, jak má platba dopadnout.
          </DialogDescription>
        </DialogHeader>
        <p className="flex items-end justify-between gap-2 rounded-item bg-muted px-4 py-3">
          <span className="text-2xl font-extrabold tracking-tight tabular-nums">{amount}</span>
          <span className="text-sm text-muted-foreground tabular-nums">
            {activeClientsLabel(statement.activeClients)}
          </span>
        </p>
        <RadioGroup
          value={outcome}
          onValueChange={(value) => {
            setOutcome(value as PaymentOutcome)
          }}
          aria-label="Výsledek ukázkové platby"
        >
          {outcomes.map((option) => (
            <label
              key={option.value}
              htmlFor={`${idPrefix}-${option.value}`}
              className={cn(
                "flex min-h-touch cursor-pointer items-start gap-3 rounded-item border bg-card p-3",
                outcome === option.value ? "border-primary bg-accent" : "border-border",
              )}
            >
              <RadioGroupItem
                id={`${idPrefix}-${option.value}`}
                value={option.value}
                className="mt-1"
              />
              <span>
                <span className="block font-semibold">{option.label}</span>
                <span className="block text-sm text-muted-foreground">{option.description}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
        {isDeclined && (
          <p
            role="alert"
            className="rounded-item bg-warning px-4 py-3 text-sm font-semibold text-warning-foreground"
          >
            Platba byla zamítnuta. {month} zůstává nezaplacený, poslali jsme ti e-mail. Můžeš to
            zkusit znovu.
          </p>
        )}
        <Button
          size="lg"
          onClick={submit}
          disabled={pay.isPending}
        >
          {pay.isPending ? "Platím…" : `Zaplatit ${amount}`}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
