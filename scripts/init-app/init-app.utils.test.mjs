import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  brandShades,
  contrast,
  readIdentity,
  renameText,
  resolveOptions,
  rewriteAppConfig,
  rewriteBrandCss,
  rewriteFavicon,
  slugify,
} from "./init-app.utils.mjs";

const APP_CONFIG = `export const APP_CONFIG = {
  name: "Agent App",
  slug: "agent-app",
  tagline: "An agent in your corner",
  agent: {
    name: "Assistant",
  },
  email: {
    from: "Agent App <onboarding@resend.dev>",
  },
} as const;
`;

const current = { name: "Agent App", slug: "agent-app", packageName: "agent-starter" };

describe("resolveOptions", () => {
  it("slugifies the name when no slug is given", () => {
    assert.equal(slugify("Ácme  Helper 2!"), "acme-helper-2");
    assert.deepEqual(resolveOptions({ name: " Acme Helper " }).options.slug, "acme-helper");
  });

  it("lists every answer it can't use", () => {
    const result = resolveOptions({ name: 'Bad "name"', slug: "Bad_Slug", email: "nope", primary: "blue", agent: " " });

    assert.equal(result.ok, false);
    assert.equal(result.problems.length, 5);
  });

  it("refuses a missing name", () => {
    assert.equal(resolveOptions({}).ok, false);
  });
});

describe("brandShades", () => {
  it("derives a darker hover and readable text for each colour", () => {
    const shades = brandShades({ primary: "#2f5d8a", secondary: "#f2c94c" });

    assert.equal(shades["brand-primary"], "#2f5d8a");
    assert.ok(contrast(shades["brand-primary-hover"], "#ffffff") > contrast("#2f5d8a", "#ffffff"));
    assert.equal(shades["brand-on-primary"], "#ffffff");
    assert.equal(shades["brand-on-secondary"], "#1c1917");
    assert.ok(contrast(shades["brand-secondary-tint"], "#ffffff") < contrast("#f2c94c", "#ffffff"));
  });

  it("leaves out the colours that weren't given", () => {
    assert.deepEqual(Object.keys(brandShades({ primary: "#2f5d8a" })), ["brand-primary", "brand-primary-hover", "brand-on-primary"]);
  });
});

describe("renameText", () => {
  it("renames the display name, slug, package scope and root package", () => {
    const text = `Agent App | @agent-app/contracts | agent-app-db | "name": "agent-starter"`;

    assert.equal(
      renameText(text, current, { name: "Acme", slug: "acme" }),
      `Acme | @acme/contracts | acme-db | "name": "acme"`,
    );
  });

  it("doesn't rename twice when the new slug contains the old one", () => {
    assert.equal(renameText("agent-app agent-starter", current, { name: "Agent App Pro", slug: "agent-app-pro" }), "agent-app-pro agent-app-pro");
  });

  it("reads the current identity back after a rename, so it can run again", () => {
    const renamed = renameText(APP_CONFIG, current, { name: "Acme", slug: "acme" });

    assert.deepEqual(readIdentity(renamed, `{"name":"acme"}`), { name: "Acme", slug: "acme", packageName: "acme" });
  });
});

describe("rewriteAppConfig", () => {
  it("sets the agent, tagline and sender address and keeps the rest", () => {
    const next = rewriteAppConfig(APP_CONFIG, { agent: "Ada", tagline: "Help, fast", email: "hi@acme.com" });

    assert.match(next, /^ {4}name: "Ada",$/m);
    assert.match(next, /^ {2}tagline: "Help, fast",$/m);
    assert.match(next, /from: "Agent App <hi@acme\.com>",/);
    assert.match(next, /^ {2}name: "Agent App",$/m);
  });
});

describe("brand files", () => {
  it("replaces only the given tokens in brand.css", () => {
    const css = "  --brand-primary: #5a3826;\n  --brand-secondary: #3f5036;\n";

    assert.equal(rewriteBrandCss(css, { "brand-primary": "#2f5d8a" }), "  --brand-primary: #2f5d8a;\n  --brand-secondary: #3f5036;\n");
  });

  it("sets the favicon's light fill and keeps its dark one", () => {
    const svg = "<style>path{fill:#5a3826}@media (prefers-color-scheme:dark){path{fill:#f8eedc}}</style>";

    assert.equal(rewriteFavicon(svg, "#2f5d8a"), "<style>path{fill:#2f5d8a}@media (prefers-color-scheme:dark){path{fill:#f8eedc}}</style>");
  });
});
