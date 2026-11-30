import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanColliderDistance } from "../../posture/internal/HumanColliderDistance";
import { HumanColliders } from "../../posture/internal/HumanColliders";

/*
 * The forward reach of a sphere held between both palms in front of the body.
 * The phrase's own reach applies where it already clears the pelvis, trunk,
 * neck and head colliders. Elsewhere the sphere moves forward along the
 * heading until its surface just clears them.
 *
 * A smooth maximum joins the two reaches. Its blend width is the sphere's
 * radius, so the hands change speed over about one radius of travel instead of
 * at a corner. The blend only ever adds clearance.
 * Parameter body: The body whose colliders the sphere must clear.
 * Parameter radius: The sphere's radius, metres.
 * Returns: A reader of the required forward reach from the current posture.
 */
export function ballCourtChamber(
  body: IAutoMovieMotionHumanBody,
  radius: number,
): Chamber {
  const bones: ReturnType<typeof HumanTrunk.prepareResolve> =
    HumanTrunk.prepareResolve(body, TRUNK);
  const place: ReturnType<typeof HumanColliders.preparePlaced> =
    HumanColliders.preparePlaced(body, TRUNK);
  return (posture, resolution, origin, forward, reach): number =>
    chamber(
      HumanColliderDistance.prepare(place(bones(posture, resolution))),
      body.measure.stature,
      origin,
      forward,
      reach,
      radius,
    );
}

/*
 * A read on the current trunk and head, borrowing the current FK workspace.
 * The origin is the sphere's centre at zero forward reach, in world metres.
 */
type Chamber = (
  posture: IAutoMovieMotionHumanPosture,
  resolution: Parameters<ReturnType<typeof HumanTrunk.prepareResolve>>[1],
  origin: IAutoMovieVector3,
  forward: IAutoMovieVector3,
  reach: number,
) => number;

function chamber(
  distanceAt: ReturnType<typeof HumanColliderDistance.prepare>,
  stature: number,
  origin: IAutoMovieVector3,
  forward: IAutoMovieVector3,
  reach: number,
  radius: number,
): number {
  function clear(distance: number): boolean {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineVector3.scale(forward, distance),
    );
    return distanceAt(centre, centre).distance >= radius;
  }

  /*
   * A clear centre keeps the whole sphere off every collider. The front of the
   * midline leaves no hollow that wide, so the clear centres ahead of the body
   * form one interval and bisection finds its rear end to the stated precision.
   */
  function least(): number {
    if (clear(0)) return 0;
    let inside: number = 0;
    let outside: number = radius;
    while (!clear(outside)) {
      inside = outside;
      outside *= 2;
      if (outside > stature)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "ball",
          value: radius,
          reason:
            "the held ball cannot clear the trunk within one stature ahead of it",
          fix: "use a ball that fits in front of the performer",
        });
    }
    while (outside - inside > PRECISION) {
      const middle: number = (inside + outside) / 2;
      if (clear(middle)) outside = middle;
      else inside = middle;
    }
    return outside;
  }

  return smoothMax(reach, least(), radius);
}

function smoothMax(a: number, b: number, width: number): number {
  return (a + b + Math.hypot(a - b, width)) / 2;
}

/*
 * The midline bones a held ball faces: the pelvis, trunk, neck and head. The
 * arms that hold the ball and the legs below it stay out of the query.
 */
const TRUNK: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>([
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
    "jaw",
  ]);

const PRECISION: number = 1e-6;
