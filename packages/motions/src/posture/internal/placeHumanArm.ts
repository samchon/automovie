import type {
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

import { placeHumanArmGeometry } from "./placeHumanArmGeometry";
import { resolveHumanArmChain } from "./resolveHumanArmChain";

/*
 * The arm placed in a frame.
 * Parameter setup: The arm.
 * Parameter at: The frame.
 * Parameter c: The coordinates.
 * Parameter surface: Whether to place the collider probes too.
 * Returns: The arm placed.
 */
export function placeHumanArm(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  c: readonly number[],
  surface: boolean = true,
): IAutoMovieMotionHumanArmGeometry.IPlaced {
  return placeHumanArmGeometry(
    setup,
    at,
    resolveHumanArmChain(setup, at, c),
    surface,
  );
}
