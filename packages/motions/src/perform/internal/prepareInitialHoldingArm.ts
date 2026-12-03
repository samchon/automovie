import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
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
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareStandPosture } from "../../compose/locomotion/stand";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { prepareOmitHumanLimbs } from "../../posture/internal/prepareOmitHumanLimbs";

/*
 * The upper arm of an arm that holds a prop from the film's start, its elbow
 * flexed by `elbow` and its forearm ahead: the stance's relaxed upper arm
 * (`stand.relaxed`), abducted as far as the forearm and the hand need to stand
 * clear of the rest of the body by their exact convex distance
 * (`AutoMovieEnginePhysics.prepareShapePairContact`), and no further. The relaxed
 * abduction clears a hanging arm's digits; flexed ahead, the forearm lies
 * across the waist instead (an m-average forearm 14.2 mm past its reference
 * in the spine), which the colliders' corner probes read as clear.
 *
 * Abduction turns the arm about the shoulder's front-to-back axis, so the
 * forearm's nearest point `p` moves at `ω × (p − c)` a radian, `c` the
 * shoulder and `ω` that axis turned outward; the distance gains that velocity
 * against the contact's normal. Each step is that closed form from one exact
 * reading (Newton's method on the signed distance), the next reading checks
 * it.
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
  const left: boolean = side === "left";
  const relaxed: readonly [number, number, number] = (left
    ? body.relaxed.leftUpperArm
    : body.relaxed.rightUpperArm) ?? [0, 0, 0];
  const shoulder: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = prepareOmitHumanLimbs([
    left ? "leftArm" : "rightArm",
  ])(standing.limbs);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const poseOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  // Each bone's part: the forearm and the hand, another bone of the holding arm,
  // or the rest of the body.
  const lower: AutoMovieHumanoidBone = left ? "leftLowerArm" : "rightLowerArm";
  const hand: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const own: RegExp = new RegExp(
    `^${side}(Shoulder$|UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)`,
  );
  const parts: readonly ("ahead" | "arm" | "rest")[] =
    AutoMovieEngineBoneNames.map(
      (bone: AutoMovieHumanoidBone): "ahead" | "arm" | "rest" =>
        bone === lower || bone === hand
          ? "ahead"
          : own.test(bone)
            ? "arm"
            : "rest",
    );
  // The forearm's and the hand's shapes against the rest of the body's, each
  // pair's exact distance prepared once, with the places of the two segments.
  const segments: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments;
  const partOf = (
    segment: IAutoMovieMotionHumanColliders.ISegment,
  ): "ahead" | "arm" | "rest" =>
    parts[AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone]]!;
  const pairs: readonly IPair[] = segments.flatMap(
    (a: IAutoMovieMotionHumanColliders.ISegment, first: number): IPair[] =>
      partOf(a) !== "ahead"
        ? []
        : segments.flatMap(
            (b: IAutoMovieMotionHumanColliders.ISegment, second: number): IPair[] =>
              partOf(b) !== "rest"
                ? []
                : a.shapes.flatMap(
                    (sa: IAutoMovieMotionHumanColliders.ISegment["shapes"][number]): IPair[] =>
                      b.shapes.map(
                        (sb: IAutoMovieMotionHumanColliders.ISegment["shapes"][number]): IPair => ({
                          first,
                          second,
                          contact: AutoMovieEnginePhysics.prepareShapePairContact(
                            sa,
                            sb,
                          ),
                        }),
                      ),
                  ),
          ),
  );
  function reading(abduction: number): IReading {
    const bones: IAutoMovieResolvedBones = poseOf(
      resolve({
        ...standing,
        joints: {
          ...standing.joints,
          ...poseInitialHoldingArm(
            side,
            [relaxed[0], abduction, relaxed[2]],
            elbow,
          ),
        },
        limbs,
      }).pose,
    );
    const placed: ReturnType<typeof place> = place(bones);
    let least: IAutoMoviePhysicalShapePairContact | undefined;
    for (const { first, second, contact: pair } of pairs) {
      const contact: IAutoMoviePhysicalShapePairContact = pair(
        placed[first]!.pose,
        placed[second]!.pose,
      );
      if (least === undefined || contact.distance < least.distance)
        least = contact;
    }
    return {
      contact: least!,
      shoulder: bones[shoulder]!.worldPosition,
      hips: bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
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
  return [relaxed[0], abduction, relaxed[2]];
}

/*
 * The joints of an arm that holds a prop from the film's start: its upper arm,
 * its elbow's flexion in degrees and a straight wrist.
 */
export function poseInitialHoldingArm(
  side: AutoMovieHumanSide,
  upper: readonly [number, number, number],
  elbow: number,
): IAutoMovieMotionHumanPosture["joints"] {
  return side === "left"
    ? {
        leftUpperArm: upper,
        leftLowerArm: [elbow, 0, 0],
        leftHand: [0, 0, 0],
      }
    : {
        rightUpperArm: upper,
        rightLowerArm: [elbow, 0, 0],
        rightHand: [0, 0, 0],
      };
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
 * One reading of the holding arm at an abduction: the forearm's or the hand's
 * nearest contact with the rest of the body, the shoulder and the hips.
 */
interface IPair {
  first: number;
  second: number;
  contact: ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact>;
}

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
