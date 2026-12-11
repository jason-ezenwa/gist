import { z } from "zod";

export type PreferenceOption<Value extends string> = {
  value: Value;
  label: string;
};

// What a reader picks in "Lately, I've been reading…".
export const GENRES = [
  { value: "romance", label: "Romance" },
  { value: "mysteries", label: "Mysteries" },
  { value: "fantasy", label: "Fantasy" },
  { value: "thrillers", label: "Thrillers" },
  { value: "literary", label: "Literary" },
  { value: "big-ideas", label: "Big ideas" },
  { value: "memoir", label: "Memoir" },
] as const satisfies readonly PreferenceOption<string>[];

export type Genre = (typeof GENRES)[number]["value"];

export const GENRE_VALUES = GENRES.map((genre) => genre.value) as [
  Genre,
  ...Genre[],
];

// How a reader likes their recaps: a tilt on the chapter's own voice.
export const RECAP_STYLES = [
  { value: "messy", label: "Messy" },
  { value: "thoughtful", label: "Thoughtful" },
  { value: "brief", label: "Brief" },
] as const satisfies readonly PreferenceOption<string>[];

export type RecapStyle = (typeof RECAP_STYLES)[number]["value"];

export const RECAP_STYLE_VALUES = RECAP_STYLES.map((style) => style.value) as [
  RecapStyle,
  ...RecapStyle[],
];

export const DEFAULT_RECAP_STYLE: RecapStyle = "messy";

export function genreLabel(genre: Genre): string {
  return GENRES.find((option) => option.value === genre)?.label ?? genre;
}

export function recapStyleLabel(style: RecapStyle): string {
  return RECAP_STYLES.find((option) => option.value === style)?.label ?? style;
}

export const genresSchema = z
  .array(z.enum(GENRE_VALUES))
  .min(1, "Pick at least one genre")
  .refine((genres) => new Set(genres).size === genres.length, {
    message: "Pick each genre once",
  });

export const recapStyleSchema = z.enum(RECAP_STYLE_VALUES);

export const createProfileSchema = z.strictObject({
  genres: genresSchema,
  recapStyle: recapStyleSchema,
});

export const updateProfileSchema = z
  .strictObject({
    genres: genresSchema.optional(),
    recapStyle: recapStyleSchema.optional(),
  })
  .refine(
    (body) => body.genres !== undefined || body.recapStyle !== undefined,
    {
      message: "Change at least one preference",
    },
  );

export type CreateProfileRequest = z.infer<typeof createProfileSchema>;

export type UpdateProfileRequest = z.infer<typeof updateProfileSchema>;

export type ProfileResponse = {
  id: string;
  genres: Genre[];
  recapStyle: RecapStyle;
  createdAt: string;
  updatedAt: string;
};
