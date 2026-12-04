import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  AutoMovieHumanSide,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanTouchEffectorGoal } from "../touch-placement/prepareHumanTouchEffectorGoal";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IHumanTouchPresentation } from "./IHumanTouchPresentation";

/**
 * The other arm brought up for a hand to touch a region on it: its forearm held
 * across the front of the waist, the wrist on the body's midline half way from
 * the hips to the shoulders and a forearm's length ahead of the hips, the palm
 * down and the fingers toward the touching hand, the elbow on the hanging arm's
 * side. Null when the region does not ride the other arm.
 * Parameter context: The action's context.
 * Parameter side: The touching hand.
 * Parameter target: The touch's target.
 * Returns: The presented arm, or null.
 */
export function touchPresented(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionTarget,
): IHumanTouchPresentation | null {
  if (target.kind !== "self") return null;
  const body = context.body;
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const bone = body.surfaces.regions[target.region].bone;
  if (
    bone !== `${other}UpperArm` &&
    bone !== `${other}LowerArm` &&
    bone !== `${other}Hand`
  )
    return null;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const frame: IAutoMovieMotionHumanFrame = {
    origin: entry.root,
    yaw: entry.yaw,
  };
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const shoulder: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex[`${other}UpperArm`]]!;
  const at: IAutoMovieVector3 = prepareHumanFramePoint(frame)({
    x: 0,
    y: (hips.y + shoulder.y) / 2,
    z: hips.z + body.measure.forearm,
  });
  // The fingers point toward the touching hand's side: world +X is the
  // body's left at yaw 0.
  const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanFrameTurn(entry.yaw),
    { x: side === "left" ? 1 : -1, y: 0, z: 0 },
  );
  const bend = AutoMovieMotionHumanBend.prepareHang(body, other);
  const goal: IAutoMovieHumanLimbGoal = prepareHumanTouchEffectorGoal(
    body,
    other,
    { surface: "palm", shape: "flat" },
  )(
    at,
    { x: 0, y: 1, z: 0 },
    across,
    bend(entry),
  );
  return {
    side: other,
    goal,
    bones: preparePoseBones(body)(
      prepareResolveHumanPosture(body)({
        ...entry,
        limbs: { ...entry.limbs, [`${other}Arm`]: goal },
      }).pose,
    ),
  };
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry";
