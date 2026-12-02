import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assembleHumanArmTarget } from "../../compose/internal/assembleHumanArmTarget";
import { prepareHumanArmTargetTarget } from "../../compose/internal/prepareHumanArmTargetTarget";
import { HumanHand } from "./HumanHand";
import { prepareAssembleHumanHandTarget } from "./assembleHumanHandTarget";
import { preparePlaceHumanHandSurface } from "./placeHumanHandSurface";
import { prepareHumanHandAlignment } from "./alignHumanHandSurface";
import { prepareHumanHandSurface } from "./placeHumanHandSurface";
import { prepareHumanFramePoint } from "./humanFramePoint";

/*
 * Build the original surface-on-place hand target with one orientation and one
 * actual bend decision; the prepared companion shares fixed geometry.
 */
export function prepareHumanHandPlacedTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  options: IAutoMovieMotionHumanTarget.IHand,
): (
  posture: IPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, HumanHandTargetPlace>,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const surface: IAutoMovieMotionHumanHand.Surface = options.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = options.shape ?? "relaxed";
  const local: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    side,
    surface,
    shape,
  )();
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(
    prepareHumanHandAlignment(local),
  );
  const wrist: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(body, side, options, surface, shape);
  return (
    posture: IPosture,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, HumanHandTargetPlace>,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(place.normal),
      -1,
    );
    const rotation: IAutoMovieQuaternion = orient(
      posture,
      normal,
      options.forward,
    );
    return assemble(
      posture,
      place.point,
      rotation,
      (): IAutoMovieVector3 => wrist(place.point, rotation).point,
    );
  };
}

/*
 * Prepare fixed side/surface/shape/normal/options for one unchanged body.
 * Preparation builds the fixed geometry. Each requested point and posture
 * still receives its actual preset or numerical bend decision.
 *
 * States fixed versus varying dependencies and fresh rotation output. Surface
 * offset and explicit-forward alignment are independent of the target point
 * and trunk posture; their rotated offset translates rigidly, while an absent
 * forward still reads each current heading and every default bend uses the
 * current wrist/posture. One plan closure owns private fixed geometry and
 * calls the same oriented/target owners as the cold path; HumanHand/Bend keep
 * their original formulas. Captures original option values without modifying
 * defaults, retains ALONG and actual Bend.solve/preset fallback, and never
 * caches a bend, distance, target point or fit answer. Explicit-forward
 * consumers align once and rotate their local wrist offset at most once;
 * absent-forward consumers still align per current heading. Every numerical
 * bend retains its original bounded cost, with no measured speedup claim.
 * Fixed body surface/shape, normal and explicit forward prove geometric
 * equivalence for this plan; options and offset/rotation snapshots are
 * private, and changed body/geometry requires another preparation. The plan
 * owns one body reference and constant-size private option/offset/rotation
 * data until release; returned rotations are fresh copies and points are
 * borrowed as before, without a query/result history or external handle.
 */
export function prepareHumanHandTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  placeNormal: IAutoMovieVector3,
  options: IAutoMovieMotionHumanTarget.IHand = {},
): (
  posture: IPosture,
  point: IAutoMovieVector3,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const fixed: IAutoMovieMotionHumanTarget.IHand = structuredClone(options);
  const frame: ReturnType<typeof prepareHumanHandTargetFrame> = prepareHumanHandTargetFrame(
    body,
    side,
    placeNormal,
    fixed,
  );
  const emit: ITargetEmitter = prepareHumanArmTargetTarget(
    body,
    side,
    fixed.surface ?? "palm",
    fixed.shape ?? "relaxed",
  );
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(
      body,
      side,
      fixed,
      fixed.surface ?? "palm",
      fixed.shape ?? "relaxed",
      emit,
    );
  return (
    posture: IPosture,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const current: ReturnType<ReturnType<typeof prepareHumanHandTargetFrame>> =
      frame(posture);
    return assemble(
      posture,
      point,
      current.rotation,
      (): IAutoMovieVector3 => current.place(point).point,
    );
  };
}

/*
 * Prepare only the existing hand orientation and lazy wrist placement. Body
 * geometry, side, normal and options stay unchanged; a frame reads its
 * current heading when forward is absent and returns fresh rotation data plus
 * a placer of actual world-metre surface points. No bend is requested, so
 * callers that supply their own actual elbow search do not compute a
 * discarded default solve. Full prepare consumes this same geometry and
 * retains its original bend/preset. Fixed explicit-forward alignment and its
 * rotated local offset are calculated before returning the frame reader;
 * changing-heading frames align anew. Only constant geometry and body
 * metadata are retained, with no pose/point/result/time history.
 */
export function prepareHumanHandTargetFrame(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  placeNormal: IAutoMovieVector3,
  options: Pick<
    IAutoMovieMotionHumanTarget.IHand,
    HumanHandTargetPrepareFrameOptions
  > = {},
): (posture: IPosture) => IHumanHandTargetPrepareFrameResult {
  const fixed: typeof options = structuredClone(options);
  const inputNormal: IAutoMovieVector3 = { ...placeNormal };
  const surface: IAutoMovieMotionHumanHand.Surface = fixed.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = fixed.shape ?? "relaxed";
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.normalize(inputNormal),
    -1,
  );
  const local: IAutoMovieMotionHumanHand.IFrame = structuredClone(
    HumanHand.prepareOffset(body, side, surface, shape)(),
  );
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment(local);
  if (fixed.forward !== undefined) {
    const aligned: IAutoMovieQuaternion = align({
      normal,
      forward: fixed.forward,
    });
    const place: ReturnType<typeof prepareHumanHandSurface> =
      prepareHumanHandSurface(local.point, aligned);
    return (): IHumanHandTargetPrepareFrameResult => ({
      surface,
      shape,
      rotation: { ...aligned },
      place,
    });
  }
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(align);
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  return (posture: IPosture): IHumanHandTargetPrepareFrameResult => {
    const aligned: IAutoMovieQuaternion = orient(
      posture,
      normal,
      fixed.forward,
    );
    const current: IAutoMovieQuaternion = { ...aligned };
    return {
      surface,
      shape,
      rotation: current,
      place: (point: IAutoMovieVector3): IAutoMovieMotionHumanHand.IWrist =>
        place(point, { ...aligned }),
    };
  };
}

/*
 * Prepare one fixed surface for changing world places and headings. The
 * target reader retains the original actual preset/default Bend and lazy
 * wrist admission; the wrist reader computes only actual alignment and rigid
 * placement for a reach observation that never consumes Bend. Both share one
 * lazily copied body-local surface and rest alignment; the frame reader
 * exposes their actual rotation and lazy placement for catch ranks that
 * correct a glove pocket before placing the wrist. Every query evaluates its
 * current normal, explicit/default forward, world point and posture, without
 * retaining a target or solved result. Returned wrist points/rotations are
 * fresh, while target points remain borrowed as before; the owner releases
 * fixed geometry with its plan.
 */
export function prepareHumanHandMovingTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  options: IAutoMovieMotionHumanTarget.IHand = {},
): IHumanHandTargetPrepareMovingResult {
  const fixed: IAutoMovieMotionHumanTarget.IHand = structuredClone(options);
  const surface: IAutoMovieMotionHumanHand.Surface = fixed.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = fixed.shape ?? "relaxed";
  const local: IAutoMovieMotionHumanHand.IFrame = structuredClone(
    HumanHand.prepareOffset(body, side, surface, shape)(),
  );
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(
    prepareHumanHandAlignment(local),
  );
  const wrist: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  const emit: ITargetEmitter = prepareHumanArmTargetTarget(
    body,
    side,
    surface,
    shape,
  );
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(body, side, fixed, surface, shape, emit);
  const frame: ReturnType<typeof prepareHumanHandMovingTarget>["frame"] = (
    posture: IPosture,
    normal: IAutoMovieVector3,
    forward?: IAutoMovieVector3,
  ): IHumanHandTargetPrepareMovingFrameResult => {
    const rotation: IAutoMovieQuaternion = orient(
      posture,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(normal),
        -1,
      ),
      forward ?? fixed.forward,
    );
    return {
      rotation,
      place: (point: IAutoMovieVector3): IAutoMovieMotionHumanHand.IWrist =>
        wrist(point, rotation),
    };
  };
  return {
    frame,
    target: (
      posture: IPosture,
      place: Pick<
        IAutoMovieMotionHumanTarget.IPlace,
        HumanHandTargetPrepareMovingPlace
      >,
      forward?: IAutoMovieVector3,
    ): IAutoMovieMotionHumanArmTarget.ITarget => {
      const current: ReturnType<typeof frame> = frame(
        posture,
        place.normal,
        forward,
      );
      return assemble(
        posture,
        place.point,
        current.rotation,
        (): IAutoMovieVector3 => current.place(place.point).point,
      );
    },
    wrist: (
      posture: IPosture,
      place: Pick<
        IAutoMovieMotionHumanTarget.IPlace,
        HumanHandTargetPrepareMovingPlace2
      >,
      forward?: IAutoMovieVector3,
    ): IAutoMovieMotionHumanHand.IWrist => {
      return frame(posture, place.normal, forward).place(place.point);
    },
  };
}

/*
 * Prepare fixed body/hand/surface/shape/options for changing world places.
 * Every query reads its actual point, normal, optional forward and current
 * posture; one original alignment and actual bend/preset are evaluated. The
 * same lazy wrist feeds default Bend and the final shared goal assembler,
 * retaining preset-before-placement admission. No changing target or fitted
 * answer is reused. Only fixed hand geometry/options survive across requests;
 * mutable goal contact payloads are fresh and the per-query wrist reader
 * never escapes in the returned goal.
 */
export function prepareHumanHandGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  options: Omit<IAutoMovieMotionHumanTarget.IHand, "curl"> = {},
): (
  posture: IPosture,
  place: Pick<
    IAutoMovieMotionHumanTarget.IPlace,
    HumanHandTargetPrepareGoalPlaceResult
  >,
  forward?: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const fixed: IAutoMovieMotionHumanTarget.IHand = structuredClone(options);
  const surface: IAutoMovieMotionHumanHand.Surface = fixed.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = fixed.shape ?? "relaxed";
  const local: IAutoMovieMotionHumanHand.IFrame = structuredClone(
    HumanHand.prepareOffset(body, side, surface, shape)(),
  );
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(
    prepareHumanHandAlignment(local),
  );
  const wrist: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  // Each goal carries its own copy of the contact; a contact shorter than
  // 1e-9 metres is absent.
  const hasContact: boolean =
    AutoMovieEngineVector3.length(local.point) >= 1e-9;
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(body, side, fixed, surface, shape);
  return (
    posture: IPosture,
    place: Pick<
      IAutoMovieMotionHumanTarget.IPlace,
      HumanHandTargetPrepareGoalPlace
    >,
    forward?: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(place.normal),
      -1,
    );
    const rotation: IAutoMovieQuaternion = orient(
      posture,
      normal,
      forward ?? fixed.forward,
    );
    const placed: IAutoMovieMotionHumanHand.IWrist = wrist(
      place.point,
      rotation,
    );
    const current: IAutoMovieMotionHumanArmTarget.ITarget = assemble(
      posture,
      place.point,
      rotation,
      (): IAutoMovieVector3 => placed.point,
    );
    return assembleHumanArmTarget(
      placed,
      current.bend,
      { ...local.point },
      hasContact,
    );
  };
}

/*
 * The record of `IHumanHandTargetPrepareFrameResult`'s site.
 */
type IHumanHandTargetPrepareFrameResult = {
  surface: IAutoMovieMotionHumanHand.Surface;
  shape: IAutoMovieMotionHumanHand.Shape;
  rotation: IAutoMovieQuaternion;
  place: (point: IAutoMovieVector3) => IAutoMovieMotionHumanHand.IWrist;
};

/*
 * The alternatives of `HumanHandTargetPrepareFrameOptions`'s site.
 */
type HumanHandTargetPrepareFrameOptions = "surface" | "shape" | "forward";

/*
 * The alternatives of `HumanHandTargetPrepareMovingPlace2`'s site.
 */
type HumanHandTargetPrepareMovingPlace2 = "point" | "normal";

/*
 * The alternatives of `HumanHandTargetPrepareMovingPlace`'s site.
 */
type HumanHandTargetPrepareMovingPlace = "point" | "normal";

/*
 * The record of `IHumanHandTargetPrepareMovingResult`'s site.
 */
type IHumanHandTargetPrepareMovingResult = {
  frame: (
    posture: IPosture,
    normal: IAutoMovieVector3,
    forward?: IAutoMovieVector3,
  ) => IHumanHandTargetPrepareMovingFrameResult;
  target: (
    posture: IPosture,
    place: Pick<
      IAutoMovieMotionHumanTarget.IPlace,
      HumanHandTargetPrepareMovingTargetPlaceResult
    >,
    forward?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  wrist: (
    posture: IPosture,
    place: Pick<
      IAutoMovieMotionHumanTarget.IPlace,
      HumanHandTargetPrepareMovingWristPlaceResult
    >,
    forward?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanHand.IWrist;
};

/*
 * The alternatives of `HumanHandTargetPrepareMovingWristPlaceResult`'s site.
 */
type HumanHandTargetPrepareMovingWristPlaceResult = "point" | "normal";

/*
 * The alternatives of `HumanHandTargetPrepareMovingTargetPlaceResult`'s site.
 */
type HumanHandTargetPrepareMovingTargetPlaceResult = "point" | "normal";

/*
 * The record of `IHumanHandTargetPrepareMovingFrameResult`'s site.
 */
type IHumanHandTargetPrepareMovingFrameResult = {
  rotation: IAutoMovieQuaternion;
  place: (point: IAutoMovieVector3) => IAutoMovieMotionHumanHand.IWrist;
};

/*
 * The alternatives of `HumanHandTargetPrepareGoalPlace`'s site.
 */
type HumanHandTargetPrepareGoalPlace = "point" | "normal";

/*
 * The alternatives of `HumanHandTargetPrepareGoalPlaceResult`'s site.
 */
type HumanHandTargetPrepareGoalPlaceResult = "point" | "normal";

/*
 * Prepare the original heading/up choice of a hand's rotation.
 */
function prepareOriented(
  align: ReturnType<typeof prepareHumanHandAlignment>,
): (
  posture: IPosture,
  normal: IAutoMovieVector3,
  explicit: IAutoMovieVector3 | undefined,
) => IAutoMovieQuaternion {
  return (
    posture: IPosture,
    normal: IAutoMovieVector3,
    explicit: IAutoMovieVector3 | undefined,
  ): IAutoMovieQuaternion => {
    let forward: IAutoMovieVector3;
    if (explicit !== undefined) forward = explicit;
    else {
      const heading: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })({ x: 0, y: 0, z: 1 });
      forward =
        Math.abs(AutoMovieEngineVector3.dot(heading, normal)) < ALONG
          ? heading
          : { x: 0, y: 1, z: 0 };
    }
    return align({ normal, forward });
  };
}

/*
 * The original cosine beyond which the current heading counts as along the
 * normal.
 */
const ALONG: number = 0.9;

/*
 * The alternatives of `HumanHandTargetPlace`'s site.
 */
type HumanHandTargetPlace = "point" | "normal";

/*
 * The alternatives of `PostureItem`'s site.
 */
type PostureItem = "pitch" | "roll";

/*
 * The alternatives of `Posture`'s site.
 */
type Posture = "root" | "yaw";

/*
 * Root and clinical heading information used by the existing bend owners.
 */
type IPosture = Pick<IAutoMovieMotionHumanPosture, Posture> &
  Partial<Pick<IAutoMovieMotionHumanPosture, PostureItem>>;

/*
 * Existing raw-row producer, retaining only genuine fixed local-surface
 * geometry.
 */
type ITargetEmitter = ReturnType<
  typeof prepareHumanArmTargetTarget
>;
