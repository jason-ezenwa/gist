import { HEX, SLUG, UNSAFE_TEXT } from "./init-app.constants.mjs";

export function slugify(name) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function textProblem(label, value) {
  if (!value || !value.trim()) return `${label} can't be empty.`;
  if (UNSAFE_TEXT.test(value)) return `${label} can't contain quotes, backslashes, $, < or >.`;
  return null;
}

export function resolveOptions(raw) {
  const problems = [];
  const name = raw.name?.trim();
  const slug = raw.slug ?? (name ? slugify(name) : undefined);

  const nameProblem = textProblem("The name", name);
  if (nameProblem) problems.push(nameProblem);
  if (!slug || !SLUG.test(slug)) problems.push("The slug must be lowercase letters and digits joined by single hyphens, starting with a letter.");

  for (const [key, label] of [["agent", "The agent's name"], ["tagline", "The tagline"]]) {
    if (raw[key] === undefined) continue;
    const problem = textProblem(label, raw[key]);
    if (problem) problems.push(problem);
  }

  if (raw.email !== undefined && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(raw.email)) {
    problems.push("The sender email must be a plain address, such as hello@example.com.");
  }

  for (const key of ["primary", "secondary"]) {
    if (raw[key] !== undefined && !HEX.test(raw[key])) problems.push(`The ${key} colour must be a hex value such as #2f5d8a.`);
  }

  if (problems.length > 0) return { ok: false, problems };

  return {
    ok: true,
    options: {
      name,
      slug,
      agent: raw.agent?.trim(),
      tagline: raw.tagline?.trim(),
      email: raw.email,
      primary: raw.primary?.toLowerCase(),
      secondary: raw.secondary?.toLowerCase(),
    },
  };
}

function toRgb(hex) {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
}

function toHex(rgb) {
  return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

// `amount` of `other` mixed into `hex`, 0 to 1.
export function mix(hex, other, amount) {
  const from = toRgb(hex);
  const to = toRgb(other);
  return toHex(from.map((channel, index) => channel + (to[index] - channel) * amount));
}

function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export function onColour(hex) {
  return contrast(hex, "#ffffff") >= 4.5 ? "#ffffff" : "#1c1917";
}

export function brandShades({ primary, secondary }) {
  const shades = {};

  if (primary) {
    shades["brand-primary"] = primary;
    shades["brand-primary-hover"] = mix(primary, "#000000", 0.18);
    shades["brand-on-primary"] = onColour(primary);
  }

  if (secondary) {
    const onSecondary = onColour(secondary);
    shades["brand-secondary"] = secondary;
    shades["brand-on-secondary"] = onSecondary === "#ffffff" ? mix(secondary, "#ffffff", 0.92) : onSecondary;
    shades["brand-secondary-tint"] = mix(secondary, "#ffffff", 0.85);
  }

  return shades;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function readIdentity(appConfig, rootPackageJson) {
  const name = appConfig.match(/^ {2}name: "([^"]+)",$/m)?.[1];
  const slug = appConfig.match(/^ {2}slug: "([^"]+)",$/m)?.[1];
  const packageName = JSON.parse(rootPackageJson).name;
  if (!name || !slug) throw new Error("Couldn't find the name and slug in app-config.ts.");
  return { name, slug, packageName };
}

// One pass, so a new name that contains an old one isn't renamed twice.
export function renameText(text, current, options) {
  const replacements = new Map([
    [current.name, options.name],
    [current.packageName, options.slug],
    [current.slug, options.slug],
  ]);
  // Longest first, so the package name wins over a slug it contains.
  const pattern = new RegExp([...replacements.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|"), "g");
  return text.replace(pattern, (match) => replacements.get(match));
}

export function rewriteAppConfig(text, options) {
  let next = text;
  if (options.agent) next = next.replace(/^( {4}name: ")[^"]*(",)$/m, `$1${options.agent}$2`);
  if (options.tagline) next = next.replace(/^( {2}tagline: ")[^"]*(",)$/m, `$1${options.tagline}$2`);
  if (options.email) next = next.replace(/^( {4}from: "[^"<]*<)[^>]*(>",)$/m, `$1${options.email}$2`);
  return next;
}

export function rewriteBrandCss(text, shades) {
  return Object.entries(shades).reduce(
    (css, [token, value]) => css.replace(new RegExp(`(--${token}: )#[0-9a-fA-F]{6};`), `$1${value};`),
    text,
  );
}

// Only the light-mode fill.
export function rewriteFavicon(svg, primary) {
  return primary ? svg.replace(/(path\{fill:)#[0-9a-fA-F]{6}\}/, `$1${primary}}`) : svg;
}
