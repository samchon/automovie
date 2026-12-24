import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingDuring } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { F_SMALL } from "../../../../internal/test/people/F_SMALL";
import { M_AVERAGE } from "../../../../internal/test/people/M_AVERAGE";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanFrame as Frame } from "./AutoMovieMotionHumanFrame";

const session = motionSession.file();
const location = here();
const BODIES = [
  ["m-average", M_AVERAGE.params.body.anatomy.stature!],
  ["f-small", F_SMALL.params.body.anatomy.stature!],
] as const;

/** The performer stands off the origin and faces +X, so that a place in the world and one from the performer differ. */
const STANDS = { x: 1, y: 0, z: 2 } as const;

/** The world place of a point given from the performer who {@link STANDS}: ahead is +X there, and the left -Z. */
const placed = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: STANDS.x + z, y, z: STANDS.z - x });

/** Bring a surface of the right hand to a frame, and list what is broken. */
function brought(
  name: string,
  body: string,
  target: IAutoMovieMotionFrameTarget,
  surface: "palm" | "indexTip",
  promises: readonly IMotionFeaturePromise[],
): string[] {
  const pointing = surface === "indexTip" ? { shape: "point" as const } : {};
  return playHumanOperand({
    name: `frame-${name}-${body}`, location, promises,
    performers: [{ subject: "a", body, at: STANDS, yaw: 90 }],
    phases: [{ name: "reach", length: 0.8 }, { name: "hold", length: 0.5, event: true }, { name: "back", length: 0.8, event: true }],
    declare: () => [AutoMovieMotionHumanReach.arm<string>({
      side: "right", start: "start", back: "end", ...pointing,
      stages: [{
        type: "goal", start: "hold", end: "back",
        goal: { effector: { type: "hand", side: "right", surface }, target, align: "contact" },
      }],
    })],
  }, session);
}

/** A point of the hand is at a place while the reach holds. */
const meets = (a: IMotionFeaturePoint, b: IMotionFeaturePoint): IMotionFeaturePromise =>
  ({ type: "meet", a, b, during: actingDuring("hold", "back") });

test("a point is found from the performer, in shares of the stature and in the world", () => {
  for (const [body, stature] of BODIES) {
    const own = { x: -0.2, y: 0.62 * stature, z: 0.24 * stature };
    const shares = { x: -0.12, y: 0.62, z: 0.24 };
    const scaled = { x: shares.x * stature, y: shares.y * stature, z: shares.z * stature };
    for (const [name, target, place] of [
      ["performer", Frame.of({ target: { kind: "point", at: own, frame: "performer" } }), placed(own)],
      ["stature", Frame.relativePoint("a", { kind: "point", at: shares, frame: "stature" }), placed(scaled)],
      ["world", Frame.of({ target: { kind: "point", at: placed(own), frame: "world" } }), placed(own)],
    ] as const)
      assert.deepEqual(brought(name, body, target, "palm", [
        meets({ type: "socket", socket: "palmRight" }, { type: "world", point: place }),
      ]), [], `${name}, ${body}`);
  }
});

test("a region of the performer is found on the performer's own body, and a patch of it as far aside as it is told", () => {
  for (const [body] of BODIES) {
    const region: AutoMovieHumanoidRegion = "sternum";
    const tip: IMotionFeaturePoint = { type: "region", region: "indexTipRight" };
    for (const [name, target] of [
      ["self", Frame.of({ target: { kind: "self", region } })],
      ["person", Frame.relativePoint("a", { kind: "person", subject: "a", region })],
    ] as const)
      assert.deepEqual(brought(name, body, target, "indexTip", [
        meets(tip, { type: "region", region }),
      ]), [], `${name}, ${body}`);
    assert.deepEqual(brought("patch", body, Frame.surfacePatch({
      of: { type: "site", site: region }, placement: { type: "offset", up: 0.04, out: 0 },
    }), "indexTip", [{
      type: "past", point: tip, of: { type: "region", region }, along: { x: 0, y: 1, z: 0 },
      during: actingDuring("hold", "back"), minimum: 0.03, maximum: 0.045,
    }]), [], body);
  }
});

test("a place no arm reaches is refused", () => {
  for (const [body, stature] of BODIES)
    assert.notDeepEqual(brought("far", body, Frame.of({
      target: { kind: "point", at: { x: 0, y: 0.6, z: 1.2 * stature }, frame: "performer" },
    }), "palm", []), [], body);
});
