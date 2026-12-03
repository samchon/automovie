import {
  AutoMovieEngineAir,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieBallisticSolution,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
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
import { portableHumanPropSphere } from "../../authoring/internal/portableHumanPropSphere";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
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
  const sphere: IAutoMoviePhysicalShapeSphere | undefined = portableHumanPropSphere(prop);
  if (sphere === undefined || prop.soft !== undefined || AutoMovieMotionHumanEntry.holding(context, ball).length !== 1)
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
  const before: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(based);
  const releaseAt: number = phases.time("release");
  const shoulder: IAutoMovieRigidTransform = prepareHumanFrame(based, {
    type: "link", link: `${side}UpperArm`,
  })(before).at(releaseAt);
  const hand: IAutoMovieRigidTransform = prepareHumanFrame(based, {
    type: "link", link: `${side}Hand`,
  })(before).at(releaseAt);
  const carried: IAutoMovieRigidTransform = prepareHumanFrame(based, {
    type: "held", prop: ball,
  })(before).at(releaseAt);
  const length: number = context.body.measure.upperArm + context.body.measure.forearm;
  const floor: IAutoMovieMotionHumanFrame.IFloor = AutoMovieMotionHumanFrame.floor(
    shoulder.position, context.entry.posture.yaw,
  );
  // The planted overarm row's wrist landmark, scaled to this arm and
  // placed on the shoulder after the lead foot has landed.
  const wrist: IAutoMovieVector3 = floor.point({
    x: (side === "left" ? 0.41 : -0.41) * length,
    y: 0.25 * length,
    z: 0.44 * length,
  });
  const release: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      carried.position,
      AutoMovieEngineVector3.subtract(wrist, hand.position),
    ),
    rotation: carried.rotation,
  };
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    release.position,
    AutoMovieEngineQuaternion.rotateVector(release.rotation, sphere.transform.position),
  );
  const ahead: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(target, centre), floor.forward,
  );
  const aim: IAutoMovieBallisticSolution | null = ahead > 0
    ? AutoMovieEngineAir.prepareSolveBallisticLaunch(centre, speed)(target)
    : null;
  if (aim === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: ahead > 0 ? "the ball cannot reach this point at the stated speed" : "the aim point must lie ahead of the release",
      fix: "aim at a closer point ahead of the thrower, or raise the release speed",
    });

  const arm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.strike(based, {
    phases,
    side,
    limb: `${side}Arm`,
    goal: { effector: { type: "held", prop: ball }, target: { type: "world", transform: release } },
    drive: { type: "speed", speed },
    impact: 1,
    through: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(release.rotation),
      AutoMovieEngineVector3.normalize(aim.velocity),
    ),
    follow: 0.12 * length,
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
