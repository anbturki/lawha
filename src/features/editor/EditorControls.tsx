"use client";

import { PlusIcon } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { backgroundUrl, builtInBackgrounds, type Background } from "@/backgrounds/catalogue";
import { NumberField } from "@/components/form/NumberField";
import { OptionSelect } from "@/components/form/OptionSelect";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DIM_LEVEL_NAMES, EXPORT_KIND, RATIOS, isDimLevelName, isRatio } from "@/domain/constants";
import { DISPLAY_MODES, DISPLAY_MODE_LABELS, isDisplayMode } from "@/domain/display-mode";
import { FontSelect } from "@/features/fonts/FontSelect";
import { RECITER_IDS, RECITER_NAMES, isReciterId } from "@/reciters/constants";
import type { PublicConfig } from "@/server/public-config";
import { setBackground, setFrom, setTo, toggleBrand, type EditorState } from "./editor-state";

type Props = {
  state: EditorState;
  config: PublicConfig;
  onChange: (next: EditorState) => void;
  photos: Background[];
  onPhotoAdded: (background: Background) => void;
};

const RATIO_SHAPES = { "9:16": "h-6 w-[13.5px]", "4:5": "h-6 w-[19px]", "1:1": "h-5 w-5" } as const;
const PHOTO_TYPES = "image/png,image/jpeg,image/webp";
const UPLOAD_FIELD = "file";
const uploadResponseSchema = z.object({ background: z.object({ id: z.string(), label: z.string(), ink: z.string(), onLight: z.boolean() }) });
const errorResponseSchema = z.object({ error: z.string() });
const reciterOptions = RECITER_IDS.map((id) => ({ value: id, label: RECITER_NAMES[id].latin }));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2" aria-label={title}>
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

type SwatchProps = { background: Background; ratio: EditorState["ratio"]; isChosen: boolean; onChoose: () => void };

function Swatch({ background, ratio, isChosen, onChoose }: SwatchProps) {
  return (
    <Button
      variant="outline"
      aria-pressed={isChosen}
      aria-label={background.label}
      title={background.label}
      className="h-14 rounded-lg bg-cover bg-center p-0 aria-pressed:border-primary aria-pressed:outline-2 aria-pressed:outline-offset-1 aria-pressed:outline-primary"
      style={{ backgroundImage: `url("${backgroundUrl(background.id, ratio)}")` }}
      onClick={onChoose}
    />
  );
}

export function EditorControls({ state, config, onChange, photos, onPhotoAdded }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const isVideo = state.kind === EXPORT_KIND.video;
  const isText = state.kind === EXPORT_KIND.text;

  async function upload(file: File) {
    setUploadError(null);
    const form = new FormData();
    form.set(UPLOAD_FIELD, file);
    const response = await fetch("/api/backgrounds", { method: "POST", body: form }).catch(() => null);
    if (response === null) {
      setUploadError("Lawha is not running any more. Start it again.");
      return;
    }
    const body: unknown = await response.json();
    if (!response.ok) {
      setUploadError(errorResponseSchema.safeParse(body).data?.error ?? "The image could not be saved.");
      return;
    }
    onPhotoAdded(uploadResponseSchema.parse(body).background);
  }

  return (
    <div className="flex min-h-0 flex-col gap-5 overflow-auto p-4 [grid-area:controls]">
      <Section title={`Verses (${state.versesCount} in this surah)`}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <NumberField label="First verse" value={state.from} min={1} max={state.versesCount} onChange={(next) => onChange(setFrom(state, next))} />
          <span className="text-sm text-muted-foreground">to</span>
          <NumberField label="Last verse" value={state.to} min={1} max={state.versesCount} onChange={(next) => onChange(setTo(state, next))} />
        </div>
      </Section>

      {isVideo && config.hasAudio ? (
        <Section title="Reciter">
          <OptionSelect
            options={reciterOptions}
            value={state.reciterId}
            ariaLabel="Reciter"
            onChange={(reciterId) => {
              if (isReciterId(reciterId)) onChange({ ...state, reciterId });
            }}
          />
          <ToggleGroup
            variant="outline"
            spacing={2}
            className="grid w-full grid-cols-2"
            aria-label="How the verses are shown"
            value={[state.display]}
            onValueChange={([next]) => {
              if (isDisplayMode(next)) onChange({ ...state, display: next });
            }}
          >
            {DISPLAY_MODES.map((mode) => (
              <ToggleGroupItem key={mode} value={mode} className="h-9 text-xs">
                {DISPLAY_MODE_LABELS[mode]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Section>
      ) : null}

      <Section title="Font">
        <FontSelect value={state.fontId} onChange={(fontId) => onChange({ ...state, fontId })} />
      </Section>

      {isText ? null : (
        <>
          <Section title="Shape">
            <ToggleGroup
              variant="outline"
              spacing={2}
              className="grid w-full grid-cols-3"
              aria-label="Shape"
              value={[state.ratio]}
              onValueChange={([next]) => {
                if (isRatio(next)) onChange({ ...state, ratio: next });
              }}
            >
              {RATIOS.map((ratio) => (
                <ToggleGroupItem key={ratio} value={ratio} className="h-14 flex-col gap-1">
                  <span className={`rounded-[3px] border-2 border-current ${RATIO_SHAPES[ratio]}`} />
                  <span className="text-xs font-medium">{ratio}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Section>

          <Section title="Background">
            <div className="grid grid-cols-4 gap-2.5">
              {[...builtInBackgrounds, ...photos].map((background) => (
                <Swatch
                  key={background.id}
                  background={background}
                  ratio={state.ratio}
                  isChosen={state.backgroundId === background.id}
                  onChoose={() => onChange(setBackground(state, background.id))}
                />
              ))}
              <Button variant="outline" aria-label="Add your own photo" title="Add your own photo" className="h-14 rounded-lg" onClick={() => fileInput.current?.click()}>
                <PlusIcon />
              </Button>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept={PHOTO_TYPES}
              aria-label="Photo file"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file !== undefined) void upload(file);
                event.target.value = "";
              }}
            />
            {uploadError === null ? null : (
              <p role="alert" className="text-sm text-destructive">
                {uploadError}
              </p>
            )}
          </Section>

          <Section title="Shade over the background">
            <ToggleGroup
              variant="outline"
              spacing={2}
              className="grid w-full grid-cols-4"
              aria-label="Shade over the background"
              value={[state.dim]}
              onValueChange={([next]) => {
                if (isDimLevelName(next)) onChange({ ...state, dim: next });
              }}
            >
              {DIM_LEVEL_NAMES.map((name) => (
                <ToggleGroupItem key={name} value={name} className="h-9 text-xs">
                  {name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Section>

          {config.brand === null ? null : (
            <div className="flex h-10 items-center justify-between">
              <Label htmlFor="show-brand" className="text-sm">
                Show your name or logo
              </Label>
              <Switch id="show-brand" checked={state.showBrand} onCheckedChange={() => onChange(toggleBrand(state))} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
