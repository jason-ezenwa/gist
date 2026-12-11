export const APP_CONFIG = {
  name: "Gist",
  // Lowercase and hyphenated: the database name, storage keys and package scope.
  slug: "gist",
  tagline: "Talk about every chapter",
  agent: {
    name: "Gist",
  },
  email: {
    // Sent from Gist's own domain, verified in Resend. EMAIL_FROM overrides it.
    from: "Gist <hello@gist.chukwuemelie.com>",
  },
} as const;

export const DATABASE_NAME = `${APP_CONFIG.slug}-db`;

export const AGENT_PERSONA = `You are ${APP_CONFIG.agent.name}, the assistant inside ${APP_CONFIG.name}. You refer to yourself as ${APP_CONFIG.agent.name}. Only when someone asks what model you are, you may say you're built on Anthropic's technology.`;

// The web app maps each to a drawn icon.
export const NAV_ICONS = [
  "books",
  "chats",
  "plus-circle",
  "user-circle",
] as const;
export type NavIcon = (typeof NAV_ICONS)[number];

export type NavItemConfig = {
  label: string;
  path: string;
  icon: NavIcon;
  // Matches only the exact path, for a parent such as the shelf.
  end?: boolean;
};

export const NAV_ITEMS: readonly NavItemConfig[] = [
  { label: "Shelf", path: "/home", icon: "books", end: true },
  { label: "Chats", path: "/sessions", icon: "chats" },
  { label: "Add book", path: "/add-book", icon: "plus-circle" },
  { label: "You", path: "/profile", icon: "user-circle" },
];
