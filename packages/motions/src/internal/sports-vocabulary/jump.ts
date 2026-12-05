import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanJump,
} from "@automovie/interface";
import { JUMP_INTERRUPTS } from "../../internal/jump/JUMP_INTERRUPTS";
import { JUMP_PHYSICAL } from "../../internal/jump/JUMP_PHYSICAL";
import { JUMP_YIELDS } from "../../internal/jump/JUMP_YIELDS";
import { planJump } from "../../internal/jump/planJump";

/**
 * The jump as the action the named rows are rows of: its name, cancel table,
 * balance judgement, yields and plan.
 */
export const jump: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanJump.IParams> =
  {
    name: "jump",
    interrupts: JUMP_INTERRUPTS,
    physical: JUMP_PHYSICAL,
    yields: JUMP_YIELDS,
    plan: planJump,
  };
