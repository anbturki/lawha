import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { log } from "@clack/prompts";
import { REFUSED } from "@/server/origin-guard";
import { loadSettings } from "@/settings/load";
import { hasAudioKeys } from "@/settings/schema";
import { UserError } from "./errors";
import { emptyWorkFolder, prepareHome } from "./folder";
import { isAllowed } from "./guard";
import { packageFolder } from "./package";

const HOST = "127.0.0.1";
const STOP_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

function untilStopped(): Promise<void> {
  return new Promise((resolve) => {
    for (const signal of STOP_SIGNALS) process.once(signal, () => resolve());
  });
}

function refuse(response: ServerResponse): void {
  response.writeHead(403, { "content-type": "application/json" }).end(JSON.stringify({ error: REFUSED }));
}

function listen(server: Server, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once("error", (error: NodeJS.ErrnoException) => {
      const isTaken = error.code === "EADDRINUSE";
      reject(isTaken ? new UserError(`Port ${port} is in use. Lawha may already be open there. For another port: npx @aliturki/lawha --port ${port + 1}`) : error);
    });
    server.listen(port, HOST, resolve);
  });
}

function close(server: Server): Promise<void> {
  return new Promise((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });
}

export async function start(): Promise<void> {
  const settings = loadSettings();
  await prepareHome();
  Object.assign(process.env, { NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1", LAWHA_PACKAGE: packageFolder });

  const stopped = untilStopped();
  const { default: next } = await import("next");
  const app = next({ dev: false, dir: packageFolder, hostname: HOST, port: settings.port });
  const handle = app.getRequestHandler();
  const ready = app.prepare();
  const origin = `http://${HOST}:${settings.port}`;
  const answer = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (!isAllowed(request, origin, settings.port)) return refuse(response);
    await ready;
    await handle(request, response);
  };
  const server = createServer((request, response) => void answer(request, response));
  await listen(server, settings.port);
  try {
    await emptyWorkFolder();
    await ready;
    log.success(`Lawha is ready: ${origin}`);
    if (!hasAudioKeys(settings)) log.info("Video is off until you add keys with: npx @aliturki/lawha setup");
    log.info("Only this computer can open it. Press Ctrl+C to stop.");
    await stopped;
  } finally {
    await close(server);
    await emptyWorkFolder();
  }
}
