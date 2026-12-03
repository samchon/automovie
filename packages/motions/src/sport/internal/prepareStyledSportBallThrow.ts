import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTemplate,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody, AutoMovieMotionHumanFrame } from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law";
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
    AutoMovieMotionHumanCustody.rigidSphere(prop.prop);
  if (sphere === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "a styled delivery requires one rigid portable sphere",
      fix: "name a held spherical sports ball",
    });

  const row: IDelivery = DELIVERY[style];
  const { release, centre }: IAutoMovieMotionHumanCustody.IWristReleaseFrame =
    AutoMovieMotionHumanCustody.wristRelease(context, {
      prop: ball,
      side,
      landmark: row.wrist,
      point: sphere.transform.position,
    });
  const velocity: IAutoMovieVector3 | undefined =
    AutoMovieMotionHumanCustody.prepareElevationAim(row.elevation)(centre, target);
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
      follow: AutoMovieMotionHumanFrame.distance(context, "arm", 0.12),
    },
  });
}
