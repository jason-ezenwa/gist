import { resolve } from "node:path";

export const ROOT = resolve(import.meta.dirname, "../..");
export const APP_CONFIG = "packages/contracts/src/app-config.ts";
export const BRAND_CSS = "apps/web/src/brand.css";
export const FAVICON = "apps/web/public/favicon.svg";
export const TEMPLATE_ONLY = [".github/workflows/template-rename.yml"];
export const UNTOUCHED = [/^scripts\/init-app\//, /^LICENSE$/];

export const USAGE = `Usage: pnpm init-app --name "Acme Helper" [options]

  --name        The app's display name (required)
  --slug        Lowercase and hyphenated; defaults to the name, slugified
  --agent       The agent's name
  --tagline     The line under the name on the landing page
  --email       The sender address; the display name follows --name
  --primary     Hex colour for buttons, focus rings and the mark
  --secondary   Hex colour for avatars, meters, tiles and ready pills`;

export const HEX = /^#[0-9a-f]{6}$/i;
export const SLUG = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
// Characters that would break the TypeScript strings, the HTML title or the email header.
export const UNSAFE_TEXT = /["'`$\\<>]/;
