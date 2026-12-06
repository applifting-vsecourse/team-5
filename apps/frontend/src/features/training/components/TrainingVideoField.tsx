import { DesignIcon } from "@/components/DesignIcon"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import type { useFinishTrainingForm } from "@/features/training/hooks/useFinishTrainingForm"

export function TrainingVideoField({
  editor,
}: {
  editor: ReturnType<typeof useFinishTrainingForm>
}) {
  const { videoUrl, setVideo, videoUrlError, setVideoUrlError } = editor

  return (
    <>
      <div className="space-y-2">
        <Label
          htmlFor="training-video-url"
          className="font-bold"
        >
          Odkaz na video
        </Label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2">
            <DesignIcon name="finish-Link" />
          </span>
          <Input
            id="training-video-url"
            type="url"
            inputMode="url"
            value={videoUrl}
            onChange={(event) => {
              setVideo(event.target.value)
              if (videoUrlError) setVideoUrlError("")
            }}
            placeholder="https://youtube.com/watch?v=…"
            maxLength={500}
            aria-invalid={Boolean(videoUrlError)}
            aria-describedby={
              videoUrlError
                ? "training-video-url-error training-video-url-hint"
                : "training-video-url-hint"
            }
            className="pl-10"
          />
        </div>
        {videoUrlError && (
          <p
            id="training-video-url-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {videoUrlError}
          </p>
        )}
        <p
          id="training-video-url-hint"
          className="text-xs leading-relaxed text-muted-foreground"
        >
          Video se nenahrává — nahraj ho na YouTube jako neveřejné nebo na Google Disk (kdokoli s
          odkazem) a vlož sem odkaz.
        </p>
      </div>
    </>
  )
}
