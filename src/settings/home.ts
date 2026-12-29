import { homedir } from "node:os";
import { join, resolve } from "node:path";

type Environment = Record<string, string | undefined>;

export function homeFolder(env: Environment = process.env): string {
  return env.LAWHA_HOME ? resolve(env.LAWHA_HOME) : join(homedir(), ".lawha");
}

export function homePaths(home: string) {
  return {
    home,
    marker: join(home, ".lawha-folder"),
    settings: join(home, "settings.json"),
    backgrounds: join(home, "backgrounds"),
    browsers: join(home, "browsers"),
    work: join(home, "work"),
  };
}
