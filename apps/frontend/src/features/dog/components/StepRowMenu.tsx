import { ChevronDown, ChevronUp, GitBranch, MoreHorizontal, Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function StepRowMenu({
  stepTitle,
  isSubStep,
  isBusy,
  canMoveUp,
  canMoveDown,
  onEdit,
  onAddSubStep,
  onMoveUp,
  onMoveDown,
  onDelete,
}: {
  stepTitle: string
  isSubStep: boolean
  isBusy: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onEdit: () => void
  onAddSubStep?: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 rounded-field"
          disabled={isBusy}
          aria-label={`Akce pro krok ${stepTitle}`}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          className="min-h-touch"
          onSelect={onEdit}
        >
          <Pencil className="size-4" />
          Upravit krok
        </DropdownMenuItem>
        {!isSubStep && onAddSubStep && (
          <DropdownMenuItem
            className="min-h-touch"
            disabled={isBusy}
            onSelect={onAddSubStep}
          >
            <GitBranch className="size-4" />
            Přidat dílčí krok
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="min-h-touch"
          disabled={isBusy || !canMoveUp}
          onSelect={onMoveUp}
        >
          <ChevronUp className="size-4" />
          Posunout nahoru
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-touch"
          disabled={isBusy || !canMoveDown}
          onSelect={onMoveDown}
        >
          <ChevronDown className="size-4" />
          Posunout dolů
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-touch"
          variant="destructive"
          disabled={isBusy}
          onSelect={onDelete}
        >
          <Trash2 className="size-4" />
          Odebrat krok…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
