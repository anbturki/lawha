import { Glob } from "bun";
import { relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;

const DOMAIN_FORBIDDEN_IMPORTS = [
  /from\s+["']next(\/[^"']*)?["']/,
  /from\s+["']react(\/[^"']*)?["']/,
  /from\s+["'](node:)?fs(\/[^"']*)?["']/,
  /from\s+["']@\/(server|quran|reciters|backgrounds|settings)(\/[^"']*)?["']/,
  /from\s+["']\.\.\/(server|quran|reciters|backgrounds)(\/[^"']*)?["']/,
];

const SECRET_NAME = "QF_CLIENT_SECRET";
const SECRET_ALLOWED_PREFIXES = ["src/server/", "src/settings/", "scripts/"];

type Violation = { file: string; rule: string };

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  for await (const file of new Glob(pattern).scan({ cwd: ROOT })) {
    files.push(file);
  }
  return files;
}

async function checkDomainImports(): Promise<Violation[]> {
  const violations: Violation[] = [];
  for (const file of await listFiles("src/domain/**/*.{ts,tsx}")) {
    const source = await Bun.file(`${ROOT}${file}`).text();
    for (const forbidden of DOMAIN_FORBIDDEN_IMPORTS) {
      if (forbidden.test(source)) {
        violations.push({ file, rule: `domain imports ${forbidden.source}` });
      }
    }
  }
  return violations;
}

async function checkSecretUsage(): Promise<Violation[]> {
  const violations: Violation[] = [];
  const files = [...(await listFiles("src/**/*.{ts,tsx}")), ...(await listFiles("scripts/**/*.ts"))];
  for (const file of files) {
    if (file === "scripts/check-architecture.ts") continue;
    const allowed = SECRET_ALLOWED_PREFIXES.some((prefix) => file.startsWith(prefix));
    if (allowed) continue;
    const source = await Bun.file(`${ROOT}${file}`).text();
    if (source.includes(SECRET_NAME)) {
      violations.push({ file, rule: `${SECRET_NAME} referenced outside src/server and src/settings` });
    }
  }
  return violations;
}

const violations = [...(await checkDomainImports()), ...(await checkSecretUsage())];

if (violations.length > 0) {
  for (const violation of violations) {
    process.stderr.write(`${relative(ROOT, `${ROOT}${violation.file}`)}: ${violation.rule}\n`);
  }
  process.exit(1);
}

process.stdout.write("architecture check passed\n");
