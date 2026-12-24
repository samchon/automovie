import type { IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { onPart } from "../../statement/onPart";
import { STAGE_START } from "./STAGE_START";
import { assure } from "./assure";
import { turnedBy } from "../../statement/turnedBy";
import { walkerHips } from "./walkerHips";

/** Share of a pass for which each foot stands. */
const STANCE: number = 0.6;

/**
 * An even walk of a `walker` from the origin along +Z over a body `ground`, one pass a second.
 *
 * Each foot stands where the hip passes over it in the middle of its stance.
 *
 * @param props.stride Metres of one pass.
 * @returns The steps, the first of which begins with the staging, and the second at which
 *   they end: the last foot has had its last pass, and the others stand on their next places.
 */
export function walkerSteps(props: { readonly legs: number; readonly height: number; readonly stride: number; readonly passes: number }): {
  readonly steps: Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart>;
  readonly seconds: number;
} {
  const { legs, height, stride, passes } = props;
  const still = turnedBy("y", 0);
  const hips: readonly IAutoMovieVector3[] = walkerHips(legs);
  const spot = (hip: IAutoMovieVector3, leg: number, pass: number): IAutoMovieFrameOffset =>
    ({ type: "offset", from: onPart("ground", "top"), by: { position: { x: hip.x, y: 0, z: hip.z + stride * (pass + leg / legs + STANCE / 2) }, rotation: still } });
  const [first, ...others] = hips.map((hip, leg): AutoMovieMotionPassage.ISteps.IEnd => ({
    id: `leg${leg}`, phase: leg / legs, limb: null, hangs: leg > 0 && leg / legs + STANCE <= 1,
    contacts: [{ a: spot(hip, leg, 0), b: onPart("walker", `foot${leg}`), from: 0, to: STANCE, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 } }],
  }));
  assure(first, "a walker has legs");
  const seconds: number = passes + (legs - 1) / legs;
  return {
    seconds,
    steps: {
      ends: [first, ...others], period: { least: 1, most: 1 }, count: passes, balanced: [],
      shift: { in: onPart("ground", "top"), by: { position: { x: 0, y: 0, z: stride }, rotation: still } },
      // A foot that lands late in a pass still stands on the place of the pass before.
      beside: hips.flatMap((hip, leg) => [
        ...(leg / legs + STANCE <= 1 ? [] : [{
          a: spot(hip, leg, -1), b: onPart("walker", `foot${leg}`), from: STAGE_START, to: { ...STAGE_START, offset: leg / legs + STANCE - 1 },
        }]),
        // The steps end with the pass of the last foot. Until then the others step on.
        ...(leg === legs - 1 ? [] : [{
          a: spot(hip, leg, passes), b: onPart("walker", `foot${leg}`), from: { ...STAGE_START, offset: passes + leg / legs }, to: null, begin: { over: 0, clear: 0.03 },
        }]),
      ]),
      carrier: {
        pace: { type: "even", ramp: 0 },
        course: {
          type: "points", frame: onPart("walker"), in: { type: "world" }, points: [{ place: { x: 0, y: height, z: seconds * stride } }],
          attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
        },
      },
    },
  };
}
