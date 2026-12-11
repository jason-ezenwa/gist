import { describe, expect, it } from "vitest";
import { createProfileSchema, updateProfileSchema } from "./profile.js";

const valid = { genres: ["romance", "big-ideas"], recapStyle: "messy" };

describe("createProfileSchema", () => {
  it("accepts genres and a recap style", () => {
    expect(createProfileSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["no genres", { ...valid, genres: [] }],
    ["a genre twice", { ...valid, genres: ["romance", "romance"] }],
    ["an unknown genre", { ...valid, genres: ["poetry"] }],
    ["an unknown recap style", { ...valid, recapStyle: "loud" }],
    ["a missing recap style", { genres: valid.genres }],
    ["an unknown key", { ...valid, role: "admin" }],
  ])("rejects %s", (_, body) => {
    expect(createProfileSchema.safeParse(body).success).toBe(false);
  });
});

describe("updateProfileSchema", () => {
  it.each([
    ["genres alone", { genres: ["memoir"] }],
    ["recap style alone", { recapStyle: "brief" }],
    ["both", valid],
  ])("accepts %s", (_, body) => {
    expect(updateProfileSchema.safeParse(body).success).toBe(true);
  });

  it.each([
    ["an empty body", {}],
    ["empty genres", { genres: [] }],
    ["a genre twice", { genres: ["memoir", "memoir"] }],
    ["an unknown genre", { genres: ["poetry"] }],
    ["an unknown recap style", { recapStyle: "loud" }],
    ["an unknown key", { name: "Ada" }],
  ])("rejects %s", (_, body) => {
    expect(updateProfileSchema.safeParse(body).success).toBe(false);
  });
});
