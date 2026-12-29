import { z } from "zod";
import { SETTING_INFO, SETTING_NAMES, settingsSchema, type SettingName } from "./schema";

export type SettingDescription = { name: SettingName; env: string; about: string; initial: string; allowed: string };

type JsonProperty = { enum?: unknown[]; minimum?: number; maximum?: number; default?: unknown };

function allowedValues(property: JsonProperty): string {
  if (property.enum !== undefined) return property.enum.join(", ");
  if (property.minimum !== undefined && property.maximum !== undefined) return `${property.minimum} to ${property.maximum}`;
  return "Text";
}

/** The table of settings in the docs, read from the schema so the two cannot differ. */
export function describeSettings(): SettingDescription[] {
  const properties = z.toJSONSchema(settingsSchema, { io: "output" }).properties as Record<SettingName, JsonProperty>;
  return SETTING_NAMES.map((name) => {
    const property = properties[name];
    const initial = property.default === "" ? "Empty" : String(property.default);
    return { name, env: SETTING_INFO[name].env, about: SETTING_INFO[name].about, initial, allowed: allowedValues(property) };
  });
}
