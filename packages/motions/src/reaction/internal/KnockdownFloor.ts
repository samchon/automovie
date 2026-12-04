import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanRangeDegrees } from "../../internal/reach-range/prepareHumanRangeDegrees";
import { prepareHumanRangeLean } from "../../internal/reach-range/prepareHumanRangeLean";
import { prepareHumanRangeLimit } from "../../internal/reach-range/prepareHumanRangeLimit";
import { prepareHumanColliderMinima } from "../../posture/internal/prepareHumanColliderMinima";
import { prepareHumanFloorRest } from "../../posture/internal/prepareHumanFloorRest";
import { StrikingBody } from "../../striking/internal/StrikingBody";

/*
 * The existing knockdown fold and its body's floor fit. The law owns the clock
 * and heading; this owner evaluates the clinical fold, its collision bounds and
 * the unchanged knee, arm and elbow bisections.
 */
export namespace KnockdownFloor {
  /*
   * The trunk pitch and clinical joint angles at one phase sample.
   */
  export interface IFold {
    /*
     * Trunk pitch, degrees.
     */
    pitch: number;
    /*
     * Clinical angle triples, degrees by bone.
     */
    joints: IAutoMovieMotionHumanJoints.Angles;
  }

  /*
   * The knee, upper arm and elbow angles fitted to this body's floor rest.
   */
  export interface IFit {
    /*
     * Seated knee flexion, degrees.
     */
    knee: number;
    /*
     * Lying upper-arm flexion, degrees.
     */
    arm: number;
    /*
     * Lying elbow flexion, degrees.
     */
    elbow: number;
  }

  /*
   * A fold's floor height and ankle/hip offsets at root zero facing +Z.
   */
  export interface IMeasure {
    /*
     * Root height resting the lowest collider on the floor, metres.
     */
    floor: number;
    /*
     * Mean ankle Z relative to the root, metres.
     */
    ankle: number;
    /*
     * Hip Z relative to the root, metres.
     */
    hips: number;
  }

  /*
   * Prepare the existing fold at shares of sitting and rolling back.
   * Parameter fitted: This body's fitted angles, degrees.
   * Returns: The trunk pitch and joint angles, degrees, for the sitting
   * profile's `sit` and the rolling-back profile's `back` shares.
   */
  export function prepareFold(
    fitted: IFit,
  ): (sit: number, back: number) => IFold {
    const lyingHip: number = 0.9 * ANGLES.lying;
    return (sit: number, back: number): IFold => {
      const seat: number = sit * (1 - back);
      const hip: number = ANGLES.hip * seat + lyingHip * back;
      const knee: number = fitted.knee * seat + ANGLES.lying * back;
      const arm: number = ANGLES.lift * (1 - back) + fitted.arm * back;
      const elbow: number = ANGLES.elbow * (1 - back) + fitted.elbow * back;
      return {
        pitch: -(ANGLES.recline * seat + 88 * back),
        joints: {
          neck: [ANGLES.neck * back, 0, 0],
          leftUpperLeg: [hip, 5, 0],
          rightUpperLeg: [hip, 5, 0],
          leftLowerLeg: [knee, 0, 0],
          rightLowerLeg: [knee, 0, 0],
          leftUpperArm: [arm, ANGLES.open, 0],
          rightUpperArm: [arm, ANGLES.open, 0],
          leftLowerArm: [elbow, 0, 0],
          rightLowerArm: [elbow, 0, 0],
        },
      };
    };
  }

  /*
   * Prepare one plan's reader of a fold's floor height and ankle/hip offsets,
   * for a body that stays unchanged through the plan.
   * Parameter body: The body.
   * Returns: A reader of an evaluated fold, with an optional exact FK source
   * and same-body ROM projector borrowed from the synchronous caller and
   * never retained; it returns the three measures, metres in the root frame.
   */
  export function prepareMeasure(
    body: IAutoMovieMotionHumanBody,
  ): (
    folded: IFold,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IMeasure {
    const requested: readonly AutoMovieHumanoidBone[] = [
      ...body.colliders.bones,
      "hips",
      "leftFoot",
      "rightFoot",
    ];
    const read: ReturnType<typeof StrikingBody.prepareTrunk> =
      StrikingBody.prepareTrunk(body, requested);
    const minimum: ReturnType<typeof prepareHumanColliderMinima> =
      prepareHumanColliderMinima(body);
    return (
      folded: IFold,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IMeasure => {
      const bones: ReturnType<typeof read> = read(
        foldPosture(folded),
        projection,
      );
      return {
        floor: -minimum(bones)[0]!,
        ankle:
          (bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.z +
            bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.z) /
          2,
        hips: bones[AutoMovieEngineBoneIndex.hips]!.worldPosition.z,
      };
    };
  }

  /*
   * Fit the original knee, upper-arm and elbow floor contacts by bisection.
   * Parameter body: The body.
   * Parameter landed: The roll-back share when the seat lands.
   * Returns: The fitted angles, degrees.
   */
  export function fit(body: IAutoMovieMotionHumanBody, landed: number): IFit {
    const projection: IAutoMovieMotionHumanPosture.Projection = body.projection;
    // The colliders once each, in the order they first stand.
    const colliders: AutoMovieHumanoidBone[] = [
      ...body.colliders.bones,
    ].filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    function prepare(
      part: (bone: string) => boolean,
      support: (bone: string) => boolean,
    ): (folded: IFold) => number {
      const parts: AutoMovieHumanoidBone[] = colliders.filter(part);
      const supports: AutoMovieHumanoidBone[] = colliders.filter(support);
      const requested: AutoMovieHumanoidBone[] = colliders.filter(
        (bone: AutoMovieHumanoidBone): boolean =>
          part(bone) || support(bone),
      );
      const trunk: ReturnType<typeof StrikingBody.prepareTrunk> =
        StrikingBody.prepareTrunk(body, requested);
      const minimum: ReturnType<typeof prepareHumanColliderMinima> =
        prepareHumanColliderMinima(body, [parts, supports]);
      return (folded: IFold): number => {
        const bounds: number[] = minimum(
          trunk(foldPosture(folded), projection),
        );
        return bounds[0]! - bounds[1]!;
      };
    }
    const knees: ReturnType<typeof prepare> = prepare(SHANK, SEAT);
    const arms: ReturnType<typeof prepare> = prepare(UPPER_ARM, BODY);
    const elbows: ReturnType<typeof prepare> = prepare(FOREARM, BODY);

    // Positive at above, falling toward below, as in the original fit.
    function solve(
      above: number,
      below: number,
      of: (value: number) => number,
    ): number {
      if (of(above) <= 0) return above;
      if (of(below) >= 0) return below;
      let high: number = above;
      let low: number = below;
      for (let i: number = 0; i < 16; ++i) {
        const mid: number = (high + low) / 2;
        if (of(mid) > 0) high = mid;
        else low = mid;
      }
      return (high + low) / 2;
    }
    const fitted: IFit = { knee: 0, arm: ANGLES.lift, elbow: 0 };
    fitted.knee = solve(
      0,
      prepareHumanRangeDegrees("leftLowerLeg", "flexion")("full"),
      (knee: number): number =>
        knees(prepareFold({ ...fitted, knee })(1, landed)),
    );
    fitted.arm = solve(
      ANGLES.lift,
      prepareHumanRangeLimit("leftUpperArm")("extension") ?? 0,
      (arm: number): number => arms(prepareFold({ ...fitted, arm })(1, 1)),
    );

    // Flexion raises the forearm, so the elbow's bracket runs from 90 to zero.
    fitted.elbow = solve(90, 0, (elbow: number): number =>
      elbows(prepareFold({ ...fitted, elbow })(1, 1)),
    );
    return fitted;
  }

  /*
   * Bind one unchanged body's floor readers for repeated current postures.
   * Parameter body: The canonical body whose rig, rest and profile stay unchanged
   * for the owning plan or interval.
   * Returns: A reader of the actual posture and optional current-call FK/ROM
   * metadata; its root Y is ignored and the result is the original floor
   * height in metres.
   */
  export function prepareRest(
    body: IAutoMovieMotionHumanBody,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => number {
    // The trunk's rest: the posture without its limb goals, as every
    // knockdown reading measures it.
    const rest: ReturnType<typeof prepareHumanFloorRest> =
      prepareHumanFloorRest(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): number => rest({ ...posture, limbs: {} }, projection).floor;
  }

  /*
   * The folded clinical request, with its root at zero facing +Z.
   */
  function foldPosture(folded: IFold): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: folded.pitch,
      roll: 0,
      joints: folded.joints,
      limbs: {},
    };
  }

  /*
   * The seat's pelvis and thigh shapes.
   */
  function SEAT(bone: string): boolean {
    return bone === "hips" || bone.endsWith("UpperLeg");
  }

  /*
   * Shapes below the knee.
   */
  function SHANK(bone: string): boolean {
    return /(LowerLeg|Foot|Toes)$/.test(bone);
  }

  /*
   * Upper-arm shapes.
   */
  function UPPER_ARM(bone: string): boolean {
    return bone.endsWith("UpperArm");
  }

  /*
   * Shapes below the elbow.
   */
  function FOREARM(bone: string): boolean {
    return /(LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/.test(bone);
  }

  /*
   * All shapes outside the arms.
   */
  function BODY(bone: string): boolean {
    return !UPPER_ARM(bone) && !FOREARM(bone);
  }

  /*
   * The law's unchanged provisional clinical angle levels, degrees.
   */
  const ANGLES: Record<ANGLESEntry, number> = {
    recline: prepareHumanRangeLean()("half"),
    hip: prepareHumanRangeDegrees("leftUpperLeg", "flexion")({
      level: "deep",
      scale: 1.1,
    }),
    lying: prepareHumanRangeDegrees("leftLowerLeg", "flexion")("slight"),
    neck: prepareHumanRangeDegrees("neck", "flexion")("half"),
    lift: prepareHumanRangeDegrees("leftUpperArm", "flexion")({
      level: "slight",
      scale: 0.5,
    }),
    open: prepareHumanRangeDegrees("leftUpperArm", "abduction")("slight"),
    elbow: prepareHumanRangeDegrees("leftLowerArm", "flexion")({
      level: "light",
      scale: 0.8,
    }),
  };
}

/*
 * The alternatives of `ANGLESEntry`'s site.
 */
type ANGLESEntry =
  | "recline"
  | "hip"
  | "lying"
  | "neck"
  | "lift"
  | "open"
  | "elbow";
