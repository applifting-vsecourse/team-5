import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { useForm, useWatch } from "react-hook-form"

import { QueryState } from "@/components/QueryState"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { setApiFieldErrors } from "@/lib/api-errors"
import { emptyTrainerProfile } from "@/lib/trainerProfile"

import {
  ownTrainerProfileQueryOptions,
  toTrainerProfileFormValues,
  TRAINER_PROFILE_LIMITS,
  trainerProfileFormSchema,
  type TrainerProfileFormValues,
} from "@/features/client/api/trainerProfileApi"
import { useUpdateTrainerProfile } from "@/features/client/hooks/useUpdateTrainerProfile"

/** Trainer's optional introduction in Account (#92). */
export function TrainerProfileForm() {
  const query = useQuery(ownTrainerProfileQueryOptions())
  const update = useUpdateTrainerProfile()
  const form = useForm<TrainerProfileFormValues>({
    resolver: zodResolver(trainerProfileFormSchema),
    defaultValues: toTrainerProfileFormValues(emptyTrainerProfile),
  })
  const bio = useWatch({ control: form.control, name: "bio" })
  // The server trims the introduction, so the counter does too.
  const bioLength = bio.trim().length
  const { isDirty } = form.formState

  // A background refetch must not throw away what the trainer is typing.
  useEffect(() => {
    if (query.data && !isDirty) form.reset(toTrainerProfileFormValues(query.data))
  }, [query.data, form, isDirty])

  // On failure the hook has already toasted; a 400 on a field is also shown
  // next to that field (same as the other forms).
  const handleSubmit = async (values: TrainerProfileFormValues) => {
    try {
      form.reset(toTrainerProfileFormValues(await update.mutateAsync(values)))
    } catch (error) {
      setApiFieldErrors(error, form.setError, ["disciplines", "bio", "contact"])
    }
  }

  return (
    <section
      className="space-y-4 rounded-card border border-border bg-card p-4"
      aria-labelledby="account-trainer-profile"
    >
      <div className="space-y-1">
        <h2
          id="account-trainer-profile"
          className="text-sm font-bold text-muted-foreground"
        >
          Profil trenéra
        </h2>
        <p className="text-sm text-muted-foreground">
          Psovod ho uvidí v pozvánce a u psa, kterého s tebou sdílí. Všechna pole jsou volitelná.
        </p>
      </div>
      <QueryState
        isLoading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        errorTitle="Profil se nepodařilo načíst"
        empty={null}
      >
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex flex-col gap-5"
          >
            <FormField
              control={form.control}
              name="disciplines"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Disciplíny</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="např. Poslušnost, Nosework"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Odděl čárkou.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Krátké představení</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      className="rounded-field bg-card"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription
                    className={
                      bioLength > TRAINER_PROFILE_LIMITS.bio ? "text-destructive" : undefined
                    }
                  >
                    {bioLength} / {TRAINER_PROFILE_LIMITS.bio} znaků
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kontakt</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="např. telefon, e-mail nebo web"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    V pozvánce se nezobrazuje, uvidí ho jen psovodi, se kterými spolupracuješ.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              disabled={update.isPending}
              className="self-start"
            >
              {update.isPending ? "Ukládám…" : "Uložit profil"}
            </Button>
          </form>
        </Form>
      </QueryState>
    </section>
  )
}
