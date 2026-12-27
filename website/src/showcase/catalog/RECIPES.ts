import { bow } from "../recipes/bow";
import { boxStep } from "../recipes/boxStep";
import { cheer } from "../recipes/cheer";
import { crouch } from "../recipes/crouch";
import { jump } from "../recipes/jump";
import { salute } from "../recipes/salute";
import { scarfTurn } from "../recipes/scarfTurn";
import { shrug } from "../recipes/shrug";
import { walk } from "../recipes/walk";
import type { MotionId } from "./MOTIONS";
import type { ISceneRecipe } from "./stage";

/** The scene behind each card. Only the build reads it, since it loads the motion packages. */
export const RECIPES: Readonly<Record<MotionId, () => ISceneRecipe>> = {
  walk,
  jump,
  "box-step": boxStep,
  cheer,
  bow,
  salute,
  shrug,
  crouch,
  "scarf-turn": scarfTurn,
};
