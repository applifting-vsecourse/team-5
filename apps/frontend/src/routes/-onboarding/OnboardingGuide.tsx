import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { KeyRound, PawPrint, UserPlus } from "lucide-react"

import { InviteCodeDialog } from "@/components/InviteCodeDialog"
import { Button } from "@/components/ui/button"

import { OnboardingFlow } from "@/features/auth/components/OnboardingFlow"
import { InviteClientDialog } from "@/features/client/components/InviteClientDialog"
import { dogsQueryOptions } from "@/features/dog/api/dogsQueryOptions"
import { CreateDogDialog } from "@/features/dog/components/CreateDogDialog"

type OnboardingGuideProps = {
  isOpen: boolean
  isTrainer: boolean
  user: { id: string; name: string }
  onClose: () => void
}

/**
 * The onboarding guide with the app's real actions plugged in. Features may not
 * import one another, so the guide (auth) meets dogs and clients here (#239).
 */
export function OnboardingGuide({ isOpen, isTrainer, user, onClose }: OnboardingGuideProps) {
  const navigate = useNavigate()
  const dogs = useQuery({ ...dogsQueryOptions(), enabled: !isTrainer })
  const ownDogs = (dogs.data ?? []).filter((dog) => dog.ownerId === user.id && !dog.isArchived)

  // A handler's guide needs to know their dogs before it lays out its steps.
  if (!isTrainer && dogs.isPending) return null

  return (
    <OnboardingFlow
      isOpen={isOpen}
      isTrainer={isTrainer}
      userId={user.id}
      userName={user.name}
      ownDogs={ownDogs.map((dog) => ({
        id: dog.id,
        name: dog.name,
        trainerNames: (dog.trainers ?? []).map((trainer) => trainer.name),
      }))}
      onClose={onClose}
      onNavigate={(to) => {
        void navigate({ to })
      }}
      renderAddDog={({ disciplines }) => (
        <CreateDogDialog
          existingDogs={ownDogs}
          defaultDisciplines={disciplines}
          trigger={
            <Button
              size="lg"
              className="w-full"
            >
              <PawPrint aria-hidden="true" />
              Přidat psa
            </Button>
          }
        />
      )}
      renderEnterCode={({ onLeave }) => (
        <InviteCodeDialog
          onBeforeNavigate={onLeave}
          trigger={
            <Button
              size="lg"
              className="w-full"
            >
              <KeyRound aria-hidden="true" />
              Zadat kód
            </Button>
          }
        />
      )}
      renderInviteClient={({ onClosed }) => <InviteClientAction onClosed={onClosed} />}
    />
  )
}

function InviteClientAction({ onClosed }: { onClosed: () => void }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <Button
        size="lg"
        className="w-full"
        onClick={() => setIsOpen(true)}
      >
        <UserPlus aria-hidden="true" />
        Pozvat klienta
      </Button>
      <InviteClientDialog
        isOpen={isOpen}
        onOpenChange={(isNextOpen) => {
          setIsOpen(isNextOpen)
          if (!isNextOpen) onClosed()
        }}
      />
    </>
  )
}
