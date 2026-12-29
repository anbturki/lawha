import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import packageJson from "../package.json" with { type: "json" };

/** The built command sits in `dist`, one level inside the package. */
export const packageFolder = dirname(dirname(fileURLToPath(import.meta.url)));
export const packageVersion = packageJson.version;
