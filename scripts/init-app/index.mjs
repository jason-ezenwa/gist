#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  brandShades,
  readIdentity,
  renameText,
  resolveOptions,
  rewriteAppConfig,
  rewriteBrandCss,
  rewriteFavicon,
} from "./init-app.utils.mjs";
import { APP_CONFIG, BRAND_CSS, FAVICON, ROOT, TEMPLATE_ONLY, UNTOUCHED, USAGE } from "./init-app.constants.mjs";

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    slug: { type: "string" },
    agent: { type: "string" },
    tagline: { type: "string" },
    email: { type: "string" },
    primary: { type: "string" },
    secondary: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const resolved = resolveOptions(values);

if (!resolved.ok) {
  console.error(`${resolved.problems.join("\n")}\n\n${USAGE}`);
  process.exit(1);
}

const { options } = resolved;
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const current = readIdentity(read(APP_CONFIG), read("package.json"));

const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
  .split("\0")
  .filter((path) => path && !UNTOUCHED.some((pattern) => pattern.test(path)) && !TEMPLATE_ONLY.includes(path));

const changed = [];

for (const path of tracked) {
  const file = join(ROOT, path);
  let buffer;

  try {
    buffer = readFileSync(file);
  } catch {
    continue;
  }

  if (buffer.includes(0)) continue; // Binary

  const before = buffer.toString("utf8");
  let after = renameText(before, current, options);
  if (path === APP_CONFIG) after = rewriteAppConfig(after, options);
  if (path === BRAND_CSS) after = rewriteBrandCss(after, brandShades(options));
  if (path === FAVICON) after = rewriteFavicon(after, options.primary);

  if (after !== before) {
    writeFileSync(file, after);
    changed.push(path);
  }
}

const removed = TEMPLATE_ONLY.filter((path) => existsSync(join(ROOT, path)));
for (const path of removed) rmSync(join(ROOT, path));

console.log(`Renamed ${current.name} (${current.slug}) to ${options.name} (${options.slug}) in ${changed.length} files.`);
if (removed.length > 0) console.log(`Removed the template-only ${removed.join(", ")}.`);
console.log("Next: run `pnpm install` so the workspace links pick up the new package scope.");
