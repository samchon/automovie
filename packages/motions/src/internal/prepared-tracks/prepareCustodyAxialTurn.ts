import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { readHumanRegripSite } from "../held-regrip/humanRegripSite";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IWindow } from "./prepare-custody-axial-turn/IWindow";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanLimbTrack } from "./prepareHumanLimbTrack";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/** Turn a held prop's axis on the spot by laying the wrist about its pivot. */
export function prepareCustodyAxialTurn(
  context: IAutoMovieMotionHumanActionContext,
  held: IAutoMovieMotionHumanHeld.IHeld,
  handle: string | IAutoMovieAffordance,
  degrees: number,
  { start, end, through, motionEnd }: IWindow,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { prop, side }: IAutoMovieMotionHumanHeld.IHeld = held;
  const admitted: ReturnType<typeof readHumanRegripSite> = typeof handle === "string"
    ? readHumanRegripSite(context.prop(prop).prop, handle, context.offset + start)
    : { success: true as const, value: handle };
  if (!admitted.success) return admitted;
  const site: IAutoMovieAffordance = admitted.value;
  const under: ReturnType<typeof prepareHumanBeneath> =
    prepareHumanBeneath(context, motionEnd);
  const wrist: ReturnType<typeof prepareHumanPostureLinkFrame> =
    prepareHumanPostureLinkFrame(context.body, `${side}Hand`);
  const elbow: ReturnType<typeof prepareHumanPostureLinkFrame> =
    prepareHumanPostureLinkFrame(context.body, `${side}LowerArm`);
  const initial: IAutoMovieMotionHumanPosture = under(start);
  const hand: IAutoMovieRigidTransform = wrist(initial);
  const item: IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    { type: "held", prop },
  )(under).at(start);
  const axis: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(item)({
      position: site.frame.translation,
      rotation: site.frame.rotation,
    });
  const turn: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineQuaternion.rotateVector(axis.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
    );
  const pivot: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(hand)(axis.position);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(context.body);
  const times: readonly number[] = through > end
    ? [start, end, through]
    : [start, end];
  const bases: readonly IAutoMovieMotionHumanPosture[] =
    times.map((time: number): IAutoMovieMotionHumanPosture =>
      time === start ? initial : under(time),
    );
  const keys: readonly IHumanLimbKey[] = times.map(
    (time: number, index: number): IHumanLimbKey => {
      const base: IAutoMovieMotionHumanPosture = bases[index]!;
      const rotation: IAutoMovieQuaternion = time === start
        ? hand.rotation
        : AutoMovieEngineQuaternion.multiply(turn(degrees), hand.rotation);
      return {
        type: "stop",
        time,
        pose: assemble(base).pose,
        goal: {
          reach: "exact",
          rotation,
          point: AutoMovieEngineVector3.subtract(
            axis.position,
            AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
          ),
          bend: elbow(base).position,
        },
      };
    },
  );
  // Drake RigidTransform (a09e1934, math/rigid_transform.h) places a fixed
  // local point by R*p + t. Solve for t so the axis never leaves the pivot.
  const track: IAutoMovieMotionHumanPreparedLimb = {
    ...prepareHumanLimbTrack({
      start,
      end: through,
      body: context.body,
      limb: `${side}Arm`,
      command: "AutoMovieMotionHumanCustody.regrip",
      keys,
      position: () => prepareHumanCurve({
        type: "vector",
        keys: [{ type: "stop", time: start, value: axis.position }],
      }),
      ...(context.work === undefined ? {} : { work: context.work }),
    }),
    pivot,
  };
  const lay: ReturnType<typeof prepareLayPreparedLimb> =
    prepareLayPreparedLimb(context.body, track);
  const errors: IAutoMovieMotionError[] = [];
  for (const [index, key] of keys.entries()) {
    const shown: IAutoMovieRigidTransform = wrist(
      lay(key.time, [], bases[index]!),
    );
    const error: number = AutoMovieEngineVector3.distance(
      AutoMovieEngineRigidTransform.preparePoint(shown)(pivot),
      axis.position,
    );
    const angle: number = AutoMovieEngineQuaternion.angle(
      shown.rotation,
      key.goal.rotation,
    );
    if (
      error > AutoMovieEngineFilmTolerance.SITE ||
      angle * 180 / Math.PI > AutoMovieEngineFilmTolerance.SITE_ATTITUDE
    )
      errors.push(toHumanMotionError({
        kind: "reach",
        axis: "move.axis",
        value: site.id,
        reason: `the displayed wrist cannot keep the axis and turn at ${key.time} s`,
        fix: "bring the axis closer or turn through a smaller angle",
      }, context.offset + key.time, axis.position));
  }
  return errors.length === 0
    ? { success: true, value: prepareHumanPart({ tracks: [track] }) }
    : { success: false, value: null, errors };
}
