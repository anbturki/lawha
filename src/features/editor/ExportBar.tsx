"use client";

import { CopyIcon, DownloadIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { EXPORT_KIND, OUTPUT_SIZES, type ExportKind, type Ratio } from "@/domain/constants";
import type { Notice } from "./use-export";

type Props = {
  kind: ExportKind;
  ratio: Ratio;
  notice: Notice | null;
  hasAudio: boolean;
  rightsConfirmed: boolean;
  onRightsConfirmed: (confirmed: boolean) => void;
  isWorking: boolean;
  canExport: boolean;
  onExport: () => void;
};

const EXPORT_LABELS = { video: "Export MP4", photo: "Export PNG", text: "Copy text" } as const;
const WORKING_LABELS = { video: "Making the video", photo: "Drawing", text: "Copying" } as const;

function sizeLabel(ratio: Ratio): string {
  const { width, height } = OUTPUT_SIZES[ratio];
  return `${width} × ${height}`;
}

function Hint(props: Props) {
  const { kind, ratio, notice, hasAudio, rightsConfirmed, onRightsConfirmed } = props;
  if (notice !== null) {
    return (
      <p role={notice.isError ? "alert" : "status"} className={`text-sm ${notice.isError ? "text-destructive" : "text-muted-foreground"}`}>
        {notice.text}
      </p>
    );
  }
  if (kind === EXPORT_KIND.text) return <p className="text-sm text-muted-foreground">With verse numbers and the source</p>;
  if (kind === EXPORT_KIND.photo) return <p className="text-sm text-muted-foreground">{sizeLabel(ratio)}</p>;
  if (!hasAudio) return <p className="text-sm text-muted-foreground">Video is off until you add keys</p>;
  return (
    <div className="flex items-center gap-2">
      <Switch id="rights" checked={rightsConfirmed} onCheckedChange={onRightsConfirmed} />
      <Label htmlFor="rights" className="text-sm">
        I may use this recitation
      </Label>
    </div>
  );
}

export function ExportBar(props: Props) {
  const { kind, isWorking, canExport, onExport } = props;
  const Icon = kind === EXPORT_KIND.text ? CopyIcon : DownloadIcon;
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 bg-card px-4 py-2 [grid-area:bar]">
      <Hint {...props} />
      <Button className="h-10 shrink-0 gap-2 px-4" disabled={!canExport || isWorking} onClick={onExport}>
        {isWorking ? <Loader2Icon className="animate-spin" /> : <Icon />}
        {isWorking ? WORKING_LABELS[kind] : EXPORT_LABELS[kind]}
      </Button>
    </div>
  );
}
