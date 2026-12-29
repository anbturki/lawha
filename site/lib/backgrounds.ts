import type { BuiltInBackgroundId } from "@/backgrounds/built-in";
import type { Ratio } from "@/domain/constants";

export function backgroundFile(id: BuiltInBackgroundId, ratio: Ratio): string {
  return `${id}-${ratio.replace(":", "x")}.svg`;
}

export function backgroundFileUrl(id: BuiltInBackgroundId, ratio: Ratio): string {
  return `/backgrounds/${backgroundFile(id, ratio)}`;
}
