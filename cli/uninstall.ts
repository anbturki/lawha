import { confirm, log } from "@clack/prompts";
import { UserError } from "./errors";
import { hasPhotos, homeExists, paths, removeHome } from "./folder";
import { answered, isInteractive } from "./prompts";

type Options = { isAgreed: boolean; withPhotos: boolean };

async function ask(): Promise<Options> {
  const isAgreed = answered(await confirm({ message: `Remove the settings, keys and browser in ${paths().home}?`, initialValue: false }));
  if (!isAgreed || !(await hasPhotos())) return { isAgreed, withPhotos: false };
  const withPhotos = answered(await confirm({ message: "Remove your background photos too?", initialValue: false }));
  return { isAgreed, withPhotos };
}

export async function uninstall(flags: Options): Promise<void> {
  const { home } = paths();
  if (!(await homeExists())) {
    log.info(`Nothing to remove: there is no ${home}.`);
    return;
  }
  if (!flags.isAgreed && !isInteractive()) throw new UserError("Add --yes to remove Lawha without being asked.");
  const { isAgreed, withPhotos } = flags.isAgreed ? flags : await ask();
  if (!isAgreed) {
    log.info("Nothing was removed.");
    return;
  }
  const { isGone } = await removeHome(withPhotos);
  log.success(isGone ? `Removed ${home}` : `Removed the settings, keys and browser. Your photos and other files stay in ${home}`);
  log.info("If you installed the command itself, also run: npm uninstall -g lawha");
}
