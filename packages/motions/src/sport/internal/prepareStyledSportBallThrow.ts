import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTemplate,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { portableHumanPropSphere } from "../../authoring/internal/portableHumanPropSphere";
import { AutoMovieMotionHumanRefusal } from "../../law";
import { throwObjectLaunch } from "../../throwing/internal/throwObjectLaunch";
import type { AutoMovieMotionHumanThrowing } from "../AutoMovieMotionHumanThrowing";

/** An aimed one-handed delivery of a held sports ball. */
export interface IStyledSportBallThrow {
  /** The throwing hand. */
  side: AutoMovieHumanSide;
  /** A portable sphere already held by this hand alone. */
  ball: string;
  /** The style sets the release height, elevation and delivery time. */
  style: "overarm" | "underarm" | "toss";
  /** Where the ball's centre is meant to pass, in world metres. */
  target: IAutoMovieVector3;
}

/** The delivery's displayed wrist landmark and clock. */
interface IDelivery {
  /** Wrist relative to the shoulder, in arm lengths. +X points outward. */
  wrist: IAutoMovieVector3;
  elevation: number;
  deliver: number;
}

// Provisional screen blocking for planted deliveries. The high and low
// landmarks and the elevation choices follow the existing sports-ball rows.
// https://github.com/samchon/automovie/issues/3232
const DELIVERY: Readonly<Record<IStyledSportBallThrow["style"], IDelivery>> = {
  overarm: { wrist: { x: 0.41, y: 0.25, z: 0.44 }, elevation: 20, deliver: 0.65 },
  underarm: { wrist: { x: 0.27, y: -0.68, z: 0.36 }, elevation: 40, deliver: 0.60 },
  toss: { wrist: { x: 0.23, y: -0.39, z: 0.42 }, elevation: 50, deliver: 0.50 },
};

/** Compose a planted sport-ball delivery from a style and an aim point. */
export function prepareStyledSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IStyledSportBallThrow>,
  deliver: IAutoMovieMotionHumanTemplate<AutoMovieMotionHumanThrowing.IThrow>,
): IAutoMovieMotionHumanPrepared {
  const { side, ball, style, target }: IStyledSportBallThrow = context.params;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(ball);
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    portableHumanPropSphere(prop.prop);
  if (sphere === undefined || prop.prop.soft !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "a styled delivery requires one rigid portable sphere",
      fix: "name a held spherical sports ball",
    });

  const row: IDelivery = DELIVERY[style];
  const hand = `${side}Hand` as const;
  const shoulder = `${side}UpperArm` as const;
  const bones: IAutoMovieResolvedBones = context.body.poseResolution
    .prepareBones([shoulder, hand])
    .map(context.entry.pose);
  const arm: number = context.body.measure.upperArm + context.body.measure.forearm;
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 1, z: 0 },
  )(context.entry.posture.yaw);
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bones[AutoMovieEngineBoneIndex[shoulder]]!.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(heading, {
      x: (side === "left" ? 1 : -1) * row.wrist.x * arm,
      y: row.wrist.y * arm,
      z: row.wrist.z * arm,
    }),
  );
  // Keep the entry's grip attitude. Translating the displayed wrist by this
  // amount moves the ball's origin and each material point by the same amount.
  const entered: IAutoMovieRigidTransform = prop.frame(context.offset);
  const release: IAutoMovieRigidTransform = {
    rotation: entered.rotation,
    position: AutoMovieEngineVector3.add(
      entered.position,
      AutoMovieEngineVector3.subtract(
        wrist,
        bones[AutoMovieEngineBoneIndex[hand]]!.worldPosition,
      ),
    ),
  };
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    release.position,
    AutoMovieEngineQuaternion.rotateVector(
      release.rotation,
      sphere.transform.position,
    ),
  );
  const velocity: IAutoMovieVector3 | undefined =
    throwObjectLaunch.prepareAimed(row.elevation)(centre, target);
  if (velocity === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: `the ball released at ${row.elevation} degrees cannot reach this point`,
      fix: "use a lower aim point ahead of the release",
    });
  return deliver({
    ...context,
    params: {
      side,
      ball,
      release,
      velocity,
      deliver: row.deliver,
      recover: 0.55,
      follow: 0.12 * arm,
    },
  });
}
