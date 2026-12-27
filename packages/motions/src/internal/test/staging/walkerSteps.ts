import type { IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { LEVEL } from "../../statement/LEVEL";
import { onPart } from "../../statement/onPart";
import { STAGE_START } from "./STAGE_START";
import { assure } from "./assure";
import { walkerGait } from "./walkerGait";
import { walkerHips } from "./walkerHips";

/**
 * An even walk of a `walker` from the origin along +Z over a body `ground`.
 *
 * The feet take the turns of {@link walkerGait}, and each stands where the hip passes over it in the
 * middle of its stance.
 *
 * @param props.speed Metres per second of the trunk.
 * @returns The steps, the first of which begins with the staging, the second at which they end,
 *   and the next places of all feet. The feet that come last have then had their last pass and
 *   hang over theirs, and the others stand there already.
 */
export function walkerSteps(props: { readonly legs: number; readonly height: number; readonly speed: number; readonly passes: number }): {
  readonly steps: Omit<AutoMovieMotionPassage.ISteps, keyof IAutoMovieMotionStart>;
  readonly seconds: number;
  readonly stands: readonly [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]];
} {
  const { legs, height, speed, passes } = props;
  const { phases, stance, period } = walkerGait(legs);
  const last: number = Math.max(...phases);
  const [stride, seconds] = [speed * period, period * (passes + last)];
  const feet = walkerHips(legs).map((hip, leg) => {
    const phase: number | undefined = phases[leg];
    assure(phase !== undefined, `leg ${leg} has a phase`);
    return { hip, leg, phase, b: onPart("walker", `foot${leg}`) };
  });
  const spot = (hip: IAutoMovieVector3, phase: number, pass: number): IAutoMovieFrameOffset =>
    ({ type: "offset", from: onPart("ground", "top"), by: { position: { x: hip.x, y: 0, z: hip.z + stride * (pass + phase + stance / 2) }, rotation: LEVEL } });
  /** So many passes after the begin. */
  const after = (share: number): IAutoMovieInstantReference => ({ ...STAGE_START, offset: period * share });
  const [first, ...others] = feet.map(({ hip, leg, phase, b }): AutoMovieMotionPassage.ISteps.IEnd => ({
    id: `leg${leg}`, phase, limb: null, hangs: phase > 0 && phase + stance <= 1,
    contacts: [{ a: spot(hip, phase, 0), b, from: 0, to: stance, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 } }],
  }));
  const [stand, ...further] = feet.map(({ hip, phase, b }): IAutoMovieMotionJoin => ({ a: spot(hip, phase, passes), b }));
  assure(first && stand, "a walker has legs");
  return {
    seconds, stands: [stand, ...further],
    steps: {
      ends: [first, ...others], period: { least: period, most: period }, count: passes, balanced: [],
      shift: { in: onPart("ground", "top"), by: { position: { x: 0, y: 0, z: stride }, rotation: LEVEL } },
      // A foot that lands late in a pass still stands on the place of the pass before.
      beside: feet.flatMap(({ hip, phase, b }) => [
        ...(phase + stance <= 1 ? [] : [{ a: spot(hip, phase, -1), b, from: STAGE_START, to: after(phase + stance - 1) }]),
        // The steps end with the pass of the last feet. Until then the others step on.
        ...(phase === last ? [] : [{ a: spot(hip, phase, passes), b, from: after(passes + phase), to: null, begin: { over: 0, clear: 0.03 } }]),
      ]),
      carrier: {
        pace: { type: "even", ramp: 0 },
        course: {
          type: "points", frame: onPart("walker"), in: { type: "world" }, points: [{ place: { x: 0, y: height, z: seconds * speed } }],
          attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
        },
      },
    },
  };
}
