import type { MotionId } from "./MOTIONS";
import type { ISceneRecipe } from "./stage";

/** The scene behind each card. Only the build reads it, since it loads the motion packages. */
export const RECIPES: Readonly<Record<MotionId, () => Promise<ISceneRecipe>>> = {
  walk: async () => (await import("../recipes/walk")).walk(),
  jump: async () => (await import("../recipes/jump")).jump(),
  "box-step": async () => (await import("../recipes/boxStep")).boxStep(),
  cheer: async () => (await import("../recipes/cheer")).cheer(),
  bow: async () => (await import("../recipes/bow")).bow(),
  salute: async () => (await import("../recipes/salute")).salute(),
  shrug: async () => (await import("../recipes/shrug")).shrug(),
  crouch: async () => (await import("../recipes/crouch")).crouch(),
  "scarf-turn": async () => (await import("../recipes/scarfTurn")).scarfTurn(),
};
