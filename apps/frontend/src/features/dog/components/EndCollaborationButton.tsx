import { ConfirmDestructiveDialog } from "@/components/ConfirmDestructiveDialog"
import { Button } from "@/components/ui/button"

import { useEndCollaboration } from "@/features/dog/hooks/useEndCollaboration"

type Props =
  | {
      clientId: string
      clientName: string
      dogId?: never
      trainerId?: never
      trainerName?: never
      dogName?: never
    }
  | {
      dogId: string
      dogName: string
      trainerId: string
      trainerName: string
      clientId?: never
      clientName?: never
    }

export function EndCollaborationButton(props: Props) {
  const mutation = useEndCollaboration(props)

  return (
    <ConfirmDestructiveDialog
      title="Ukončit spolupráci?"
      description={
        props.clientId
          ? `Ukončíte spolupráci s klientem ${props.clientName} a ztratíte přístup ke všem jeho sdíleným psům. Psovodovi zůstanou plány, tréninky, záznamy i vaše odpovědi.`
          : `Trenér ${props.trainerName} okamžitě ztratí přístup ke psovi ${props.dogName}. Plán, tréninky, záznamy i odpovědi trenéra vám zůstanou. Sdílení ostatních psů se nezmění.`
      }
      confirmLabel="Ukončit spolupráci"
      onConfirm={() => {
        if (!mutation.isPending) mutation.mutate()
      }}
      trigger={
        <Button
          variant="outline"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? "Ukončování…" : "Ukončit spolupráci"}
        </Button>
      }
    />
  )
}
