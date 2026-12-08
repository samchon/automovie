import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetPlace,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import type { IEntityStage } from "./IEntityStage";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import { ORIGIN } from "./ORIGIN";
import { prepareHumanFrameAboveKnee } from "./prepareHumanFrameAboveKnee";
import { prepareHumanFrameBehindHead } from "./prepareHumanFrameBehindHead";
import { prepareHumanFrameBoxCarry } from "./prepareHumanFrameBoxCarry";
import { prepareHumanFrameChinOnFists } from "./prepareHumanFrameChinOnFists";
import { prepareHumanFrameClasp } from "./prepareHumanFrameClasp";
import { prepareHumanFrameHipSeat } from "./prepareHumanFrameHipSeat";
import { prepareHumanFrameLimbPlace } from "./prepareHumanFrameLimbPlace";
import { prepareHumanFramePosedPlace } from "./prepareHumanFramePosedPlace";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";
import { prepareHumanFrameShoulder } from "./prepareHumanFrameShoulder";
import { prepareHumanLapFrame } from "./prepareHumanLapFrame";
import { prepareHumanPresentedFrame } from "./prepareHumanPresentedFrame";
import { prepareHumanTargetFallback } from "./prepareHumanTargetFallback";
import { prepareStillFrameTarget } from "./prepareStillFrameTarget";
import { readHumanPostureRootFrame } from "./readHumanPostureRootFrame";
import { readWorldFrameTarget } from "./readWorldFrameTarget";
import { refuseHumanFramePlaceLeg } from "./refuseHumanFramePlaceLeg";
import { refuseHumanFrameSide } from "./refuseHumanFrameSide";

/**
 * A default place, taken in the performer's floor frame at its entry: the
 * place's point and normal (`humanTargetFallback`), +X the
 * performer's left made orthogonal to the normal. A side moves a place that
 * states no lateral offset before that shoulder.
 */
export function prepareHumanFramePlace(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetPlace,
  solves: IHumanFrameSolves,
): IEntityStage {
  if (target.name === "lap")
    return (binding: IEntityBinding): IEntityReader =>
      readWorldFrameTarget(prepareHumanLapFrame(context, target.entity, binding));
  if (target.name === "presented") {
    const refusal: AutoMovieMotionHumanRefusal | undefined = refuseHumanFrameSide(
      target,
    );
    if (refusal !== undefined)
      return (): IEntityReader => {
      throw refusal;
    };
    return prepareStillFrameTarget({
      type: "offset",
      of: { type: "root" },
      transform: prepareHumanPresentedFrame(context, target.side!),
    });
  }
  if (target.name === "boxCarry") {
    if (target.side !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target.side",
        value: target.side,
        reason: "a boxCarry place is centred on both carry sockets",
        fix: "omit the side",
      });
    if (target.limb === "leg") throw refuseHumanFramePlaceLeg(target);
    return prepareHumanFramePosedPlace(
      context,
      prepareHumanFrameBoxCarry(context),
    );
  }
  if (target.name === "shoulder" || target.name === "hipSeat") {
    const refusal: AutoMovieMotionHumanRefusal | undefined = refuseHumanFrameSide(
      target,
    );
    if (refusal !== undefined)
      return (): IEntityReader => {
      throw refusal;
    };
    const side: AutoMovieHumanSide = target.side!;
    return prepareHumanFramePosedPlace(
      context,
      target.name === "shoulder"
        ? prepareHumanFrameShoulder(context, side)
        : prepareHumanFrameHipSeat(context, side),
    );
  }
  if (
    target.name === "carry" ||
    target.name === "hang" ||
    target.name === "clasp" ||
    target.name === "behindHead" ||
    target.name === "chinOnFists" ||
    target.name === "aboveKnee"
  ) {
    // A place on the performer's own body rides it: read on the posture so
    // far at the second, and returned on the root, so the frame's motion is
    // the body's.
    const refusal: AutoMovieMotionHumanRefusal | undefined =
      refuseHumanFrameSide(target);
    if (refusal !== undefined)
      return (): IEntityReader => {
      throw refusal;
    };
    const side: AutoMovieHumanSide = target.side!;
    const frame: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieRigidTransform =
      target.name === "clasp"
        ? prepareHumanFrameClasp(context, side)
        : target.name === "behindHead"
          ? prepareHumanFrameBehindHead(context, side, solves.behindHead!)
          : target.name === "chinOnFists"
            ? prepareHumanFrameChinOnFists(context, side)
            : target.name === "aboveKnee"
              ? prepareHumanFrameAboveKnee(
                  context,
                  side,
                  target.normal ?? "surface",
                )
              : prepareHumanFrameLimbPlace(
                  context,
                  target.name,
                  side,
                  target.limb ?? "arm",
                  solves.carry ?? 0,
                );
    const offset: number = context.offset;
    return (binding: IEntityBinding): IEntityReader => {
      const read = prepareHumanFramePosture(context, binding.before);
      return {
        shape: { type: "offset", of: { type: "root" }, transform: ORIGIN },
        at: (
          film: number,
          input?: HumanPostureAt,
        ): IAutoMovieMotionFrameTarget.IEntity => {
          const posture: IAutoMovieMotionHumanPosture = read(
            film - offset,
            input,
          );
          return {
            type: "offset",
            of: { type: "root" },
            transform: AutoMovieEngineRigidTransform.prepareRelative(
              readHumanPostureRootFrame(posture),
            )(frame(posture)),
          };
        },
      };
    };
  }
  const defaults: IAutoMovieMotionHumanTarget.IDefault =
    HUMAN_TARGET_DEFAULTS[target.name];
  const side: AutoMovieHumanSide | undefined = target.side;
  const shifted: IAutoMovieMotionHumanTarget.IDefault =
    side === undefined || defaults.lateral !== undefined
      ? defaults
      : { ...defaults, lateral: side === "left" ? 1 : -1 };
  const placed: IAutoMovieMotionHumanTarget.IPlace = prepareHumanTargetFallback(
    context.body,
    shifted,
  )(context.entry.posture);
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(placed.normal);
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      context.entry.posture.yaw,
    ),
    { x: 1, y: 0, z: 0 },
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      left,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(left, y)),
    ),
  );
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    out,
    0,
  );
  return prepareStillFrameTarget({
    type: "world",
    transform: {
      position: placed.point,
      rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
    },
  });
}
