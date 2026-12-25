import type { AutoMovieCompiler } from "@automovie/compiler";

import type { sdkStand } from "../../../fixtures/e2e-template-sdk/internal/sdkStand.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";
import { TOUCH_CASES } from "./TOUCH_CASES.ts";
import type { loadCast } from "./loadCast.ts";

/**
 * Declare one staging in which a subject comes to a block that stands still, and submit what
 * it names to the session.
 *
 * The staging states that both go through each other, so that nothing leads the subject around
 * the block or stops it there. When it touches is the question of the case.
 *
 * @param name One of {@link TOUCH_CASES}.
 * @throws {Error} When there is no such case.
 */
export function createTouchStage(
  compiler: AutoMovieCompiler,
  modules: createTouchStage.IModules,
  name: string,
): createTouchStage.IStage {
  if (!Object.hasOwn(TOUCH_CASES, name)) throw new Error(`No case ${name}. There are ${Object.keys(TOUCH_CASES).join(", ")}.`);
  return TOUCH_CASES[name as keyof typeof TOUCH_CASES](compiler, modules);
}

/** What {@link createTouchStage} takes and gives. */
export declare namespace createTouchStage {
  /** The packages, helpers and bodies of the version under test. */
  export interface IModules extends loadCast.ISource {
    /** Lets a person stand on both feet. */
    readonly sdkStand: typeof sdkStand;
  }

  /** A staging with the ids of the two that come together. */
  export interface IStage extends IMotionStage {
    /** The body that comes. */
    readonly subject: string;

    /** The body that it comes to. */
    readonly counterpart: string;
  }
}
