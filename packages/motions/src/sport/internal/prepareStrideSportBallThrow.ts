import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanStep,
} from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law";

/** A short overarm sports-ball delivery with one forward stride. */
export interface IStrideSportBallThrow {
  /** The throwing hand, already holding the ball on its own. */
  side: AutoMovieHumanSide;
  /** A rigid portable sphere that flies without drag. */
  ball: string;
  /** How far the opposite foot advances along the entry heading, in metres. */
  stride: number;
  /** Where the ball's centre passes, in world metres ahead of the release. */
  target: IAutoMovieVector3;
  /** Positive speed in world metres per second at the release. */
  speed: number;
}

type Instant = "start" | "stride" | "plant" | "release" | "end";

/** Compose the stride, arm delivery and spherical release on one clock. */
export function prepareStrideSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IStrideSportBallThrow>,
): IAutoMovieMotionHumanPrepared {
  const { side, ball, stride, target, speed } = context.params;
  if (context.carrier !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the stride delivery supplies its own ground support",
      fix: "place the delivery after a planted stand",
    });
  AutoMovieMotionHumanEntry.held(context, { prop: ball, side, axis: "ball" });
  const prop = context.prop(ball).prop;
  const sphere: IAutoMoviePhysicalShapeSphere | undefined = AutoMovieMotionHumanCustody.rigidSphere(prop);
  if (sphere === undefined || AutoMovieMotionHumanEntry.holding(context, ball).length !== 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "the delivery needs one rigid portable sphere held in the throwing hand alone",
      fix: `enter holding a spherical sports ball solely in the ${side} hand`,
    });
  AutoMovieMotionHumanRefusal.Bound.above("speed", speed, 0, "m/s");

  // Crotin et al. distinguish stride-foot contact, double support and
  // release (PMID 25804970). The seconds are for a short staged throw.
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "stride", length: 0.4, fixed: true, event: false },
        { name: "plant", length: 0.25, fixed: true },
        { name: "release", length: 0.55, fixed: true },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanStep.lunge(context, {
    phases,
    side: side === "right" ? "left" : "right",
    travel: stride,
    start: "stride",
    time: "plant",
    back: "end",
  });
  const based: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base]);
  // Use the overarm row's wrist landmark after the lead foot has landed.
  const released: IAutoMovieMotionHumanCustody.IWristReleaseFrame =
    AutoMovieMotionHumanCustody.wristRelease(based, {
      prop: ball,
      side,
      landmark: { x: 0.41, y: 0.25, z: 0.44 },
      point: sphere.transform.position,
      time: phases.time("release"),
    });
  const through: IAutoMovieVector3 = AutoMovieMotionHumanCustody.wristLaunchDirection(
    released,
    target,
    speed,
  );

  const arm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.strike(based, {
    phases,
    side,
    limb: `${side}Arm`,
    goal: { effector: { type: "held", prop: ball }, target: { type: "world", transform: released.release } },
    drive: { type: "speed", speed },
    impact: 1,
    through,
    follow: AutoMovieMotionHumanFrame.distance(context, "arm", 0.12),
    start: "start",
    time: "release",
    end: "end",
  });
  const launch: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.launch(
    AutoMovieMotionHumanAuthoring.over(based, [arm]),
    {
      phases,
      prop: ball,
      sides: [side],
      time: "release",
      aim: { type: "speed", point: target, speed },
      followDisplayedHand: true,
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [arm, launch, AutoMovieMotionHumanHand.shape(context, { phases, side, shape: "flat", start: "release" })],
    decisive: "release",
  });
}
