/**
 * The shell commands the landing page shows and copies. The setup page gives
 * the same sequence, so the copy buttons and the guide cannot drift apart.
 */
export const LANDING_COMMANDS = {
  create: "npx automovie create my-film",
  enter: "cd my-film",
  install: "pnpm install",
  init: "git init",
  dev: "pnpm run dev",
} as const;

/** The commands of the landing page's start steps, in order. */
export const LANDING_STEPS: readonly string[] = [
  LANDING_COMMANDS.create,
  LANDING_COMMANDS.enter,
  LANDING_COMMANDS.install,
] as const;

/** The complete installation sequence that the setup guide shows. */
export const SETUP_COMMANDS: readonly string[] = [
  LANDING_COMMANDS.create,
  LANDING_COMMANDS.enter,
  LANDING_COMMANDS.install,
  LANDING_COMMANDS.init,
  LANDING_COMMANDS.dev,
] as const;
