import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { standPosture } from "../../compose/locomotion/stand";
import { standRelaxed } from "../../compose/locomotion/standRelaxed";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * The upper arm of an arm that holds a prop from the film's start, its elbow
 * flexed by `elbow` and its forearm ahead: the stance's relaxed upper arm
 * (`stand.relaxed`), abducted as far as the forearm and the hand need to stand
 * clear of the rest of the body by their exact convex distance
 * (`AutoMovieEnginePhysics.shapePairContact`), and no further. The relaxed
 * abduction clears a hanging arm's digits; flexed ahead, the forearm lies
 * across the waist instead (an m-average forearm 14.2 mm past its reference
 * in the spine), which the colliders' corner probes read as clear.
 *
 * Abduction turns the arm about the shoulder's front-to-back axis, so the
 * forearm's nearest point `p` moves at `ω × (p − c)` a radian, `c` the
 * shoulder and `ω` that axis turned outward; the distance gains that velocity
 * against the contact's normal. Each step is that closed form from one exact
 * reading (Newton's method on the signed distance), the next reading checks
 * it, and the solve is kept for the body, side and elbow.
 * Parameter body: The body.
 * Parameter side: The holding arm.
 * Parameter elbow: The elbow's flexion, degrees.
 * Returns: The upper arm's clinical angles: flexion, abduction and twist.
 */
export function prepareInitialHoldingArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbow: number,
): readonly [number, number, number] {
  const kept: Map<string, readonly [number, number, number]> =
    SOLVED.get(body) ?? new Map();
  SOLVED.set(body, kept);
  const key: string = `${side}:${elbow}`;
  const known: readonly [number, number, number] | undefined = kept.get(key);
  if (known !== undefined) return known;

  const upper: AutoMovieHumanoidBone = `${side}UpperArm`;
  const relaxed: readonly [number, number, number] = standRelaxed(body)[
    upper
  ] ?? [0, 0, 0];
  const standing: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...standing.limbs };
  delete limbs[`${side}Arm`];
  const own: RegExp = new RegExp(
    `^${side}(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)`,
  );
  function reading(abduction: number): IReading {
    const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(
        body,
        resolveHumanPosture(body, {
          ...standing,
          joints: {
            ...standing.joints,
            [upper]: [relaxed[0], abduction, relaxed[2]],
            [`${side}LowerArm`]: [elbow, 0, 0],
            [`${side}Hand`]: [0, 0, 0],
          },
          limbs,
        }).pose,
      );
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliderPlacement(body, bones);
    let least: IAutoMoviePhysicalShapePairContact | undefined;
    for (const a of placed)
      if (a.bone === `${side}LowerArm` || a.bone === `${side}Hand`)
        for (const b of placed)
          if (!own.test(b.bone) && b.bone !== `${side}Shoulder`)
            for (const sa of a.shapes)
              for (const sb of b.shapes) {
                const contact: IAutoMoviePhysicalShapePairContact =
                  AutoMovieEnginePhysics.shapePairContact(
                    a.pose,
                    sa,
                    b.pose,
                    sb,
                  );
                if (least === undefined || contact.distance < least.distance)
                  least = contact;
              }
    return {
      contact: least!,
      shoulder: bones.get(upper)!.worldPosition,
      hips: bones.get("hips")!.worldPosition,
    };
  }

  // Every abduction kept is one a reading confirmed, or the last step's when
  // the steps run out.
  let abduction: number = relaxed[1];
  for (let step: number = 0; step <= STEPS; ++step) {
    const read: IReading = reading(abduction);
    if (read.contact.distance >= 0 || step === STEPS) break;
    // The shoulder's front-to-back axis turned so that it carries the hanging
    // arm outward, away from the body's midline.
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: read.shoulder.x - read.hips.x,
      y: 0,
      z: read.shoulder.z - read.hips.z,
    });
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(DOWN, outward);
    // The distance the abduction gains a radian: the forearm's nearest point
    // moves against the normal that runs from it into the body.
    const rate: number = -AutoMovieEngineVector3.dot(
      read.contact.normal,
      AutoMovieEngineVector3.cross(
        axis,
        AutoMovieEngineVector3.subtract(read.contact.pointA, read.shoulder),
      ),
    );
    if (!(rate > 0)) break;
    abduction += ((CLEAR - read.contact.distance) / rate) * DEGREES;
  }
  const solved: readonly [number, number, number] = [
    relaxed[0],
    abduction,
    relaxed[2],
  ];
  kept.set(key, solved);
  return solved;
}

/*
 * The most Newton steps the abduction takes: the distance is nearly linear in
 * it over a few degrees, so one step clears the arm and the next reading
 * confirms it.
 */
const STEPS: number = 4;

/*
 * The clearance each step aims at past contact, metres: a millimetre, so a
 * step that lands short of the linear estimate still clears.
 */
const CLEAR: number = 0.001;

/*
 * Degrees in a radian.
 */
const DEGREES: number = 180 / Math.PI;

/*
 * Straight down, the direction the relaxed arm hangs in.
 */
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/*
 * The solved upper arms of each body, by side and elbow.
 */
const SOLVED: WeakMap<
  IAutoMovieMotionHumanBody,
  Map<string, readonly [number, number, number]>
> = new WeakMap();

/*
 * One reading of the holding arm at an abduction: the forearm's or the hand's
 * nearest contact with the rest of the body, the shoulder and the hips.
 */
interface IReading {
  /*
   * The nearest contact, the arm's shape first.
   */
  contact: IAutoMoviePhysicalShapePairContact;

  /*
   * The shoulder joint, world metres.
   */
  shoulder: IAutoMovieVector3;

  /*
   * The hips joint, world metres.
   */
  hips: IAutoMovieVector3;
}
