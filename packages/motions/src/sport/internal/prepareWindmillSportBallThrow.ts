import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanTrunk,
} from "../../authoring";
import { portableHumanPropSphere } from "../../authoring/internal/portableHumanPropSphere";
import { AutoMovieMotionHumanRefusal } from "../../law";

/**
 * Compose a one-revolution delivery, lead-foot loading and a shallow launch.
 *
 * WBSC 2026–2029 Fast Pitch rule 4.3.3 describes the underhand release,
 * continuous arm, forward follow-through and permitted pivot-foot drag.
 * Oliver and Plummer (2011, PMID 21678150) measured loading at stride-foot
 * contact. Oliver et al. (2021, PMC8358524) measure the pelvis and trunk at
 * foot contact and release. The clock and amplitudes below stage those
 * landmarks in a staged delivery.
 */
export function prepareWindmillSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IWindmillSportBallThrow>,
): IAutoMovieMotionHumanPrepared {
  const { side, ball, stride, target } = context.params;
  if (context.carrier !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the windmill delivery needs ground contact for its stride",
      fix: "start the delivery from two planted feet on the ground",
    });
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const lead: AutoMovieHumanSide = side === "left" ? "right" : "left";
  if (AutoMovieMotionHumanEntry.support(context, `${side}Foot`)?.support.kind !== "ground" ||
      AutoMovieMotionHumanEntry.support(context, `${lead}Foot`)?.support.kind !== "ground")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      reason: "the drive and stride feet need stationary ground plants at entry",
      fix: "enter from a two-foot ground stand",
    });
  AutoMovieMotionHumanEntry.held(context, { prop: ball, side, axis: "ball" });
  const { prop } = context.prop(ball);
  if (portableHumanPropSphere(prop) === undefined || prop.soft !== undefined ||
      AutoMovieMotionHumanEntry.holding(context, ball).length !== 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "the pitch needs one rigid portable sphere held only in the throwing hand",
      fix: `enter holding a spherical sports ball solely in the ${side} hand`,
    });
  AutoMovieMotionHumanRefusal.Bound.above("stride", stride, 0, "m");

  const { yaw, root } = context.entry.posture;
  const floor: IAutoMovieMotionHumanFrame.IFloor = AutoMovieMotionHumanFrame.floor(
    root,
    yaw,
  );
  if (floor.local(target).z <= stride)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: "the aim point must lie ahead of the advancing pitcher",
      fix: "place the aim point ahead of the stride",
    });

  const phases: IAutoMovieMotionHumanPhases<Instant> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "windup", length: 0.67, fixed: true, event: false },
        { name: "front", length: 0.67, fixed: true, event: false },
        { name: "apex", length: 0.67, fixed: true },
        { name: "plant", length: 0.10, fixed: true },
        { name: "drag", length: 0.50, fixed: true },
        { name: "low", length: 0.50, fixed: true, event: false },
        { name: "release", length: 0.13, fixed: true },
        { name: "through", length: 0.45, fixed: true, event: false },
        { name: "follow", length: 0.58, fixed: true },
      ],
    },
  );
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.footwork(
    context,
    {
      phases,
      start: "start",
      end: "end",
      steps: [
        {
          side: lead,
          leave: "apex",
          time: "plant",
          point: "ball",
          target: foot(lead, stride),
        },
        {
          side,
          leave: "drag",
          time: "follow",
          point: "ball",
          target: foot(side, stride),
          slide: true,
        },
      ],
      sink: [{ time: "plant", depth: 0.02 * context.body.measure.stature }],
    },
  );
  const based: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
    context,
    [base],
  );
  const mirror: number = side === "left" ? 1 : -1;
  // Open toward the throwing arm at plant and unwind toward the target
  // before release while the stride foot still bears.
  const trunk: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanTrunk.turn(
    based,
    {
      phases,
      by: { type: "yaw", degrees: mirror * 20 },
      start: "apex",
      end: "release",
      rise: phases.time("plant") - phases.time("apex"),
      fall: phases.time("release") - phases.time("plant"),
      righting: true,
    },
  );

  const chest: IAutoMovieMotionFrameTarget = { type: "link", link: "chest" };
  const chestAtEntry: IAutoMovieRigidTransform = entry(chest);
  const shoulder: IAutoMovieRigidTransform = {
    position: entry({ type: "link", link: `${side}UpperArm` }).position,
    rotation: floor.turn,
  };
  const course: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: chest,
    transform: AutoMovieEngineRigidTransform.prepareRelative(chestAtEntry)(
      shoulder,
    ),
  };
  const local: (world: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(
    shoulder,
  );
  const hip: IAutoMovieVector3 = local(
    entry({ type: "link", link: `${side}UpperLeg` }).position,
  );
  const arm: number = context.body.measure.upperArm + context.body.measure.forearm;
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(shoulder)(
    entry({ type: "link", link: `${side}Hand` }),
  );
  // Release falls inside the forward reach from the low point, so the hand
  // keeps moving at release. The two outward keys clear the trunk on the
  // way down and on the return to the entered arm.
  const landmarks: readonly (readonly [Instant, IAutoMovieVector3])[] = [
    ["front", point(0.30, 0.05, 0.62)],
    ["apex", point(0.35, 0.77, 0.02)],
    ["plant", point(0.42, 0.20, -0.58)],
    ["low", point(0.44, -0.62, -0.33)],
    ["through", { ...point(0.25, 0, 0.20), y: hip.y - 0.035 * arm }],
    ["follow", point(0.40, -0.44, 0.56)],
  ];
  const delivery: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
    AutoMovieMotionHumanAuthoring.over(based, [trunk]),
    {
      phases,
      side,
      start: "start",
      back: "end",
      recourse: [],
      stages: landmarks.map(
        ([start, position]): IAutoMovieMotionHumanReach.IStage<Instant> => ({
          type: "goal",
          start,
          touch: true,
          goal: {
            effector: { type: "hand", side, surface: "wrist" },
            target: {
              type: "offset",
              of: course,
              transform: { position, rotation: wrist.rotation },
            },
            align: "frame",
          },
        }),
      ),
    },
  );
  // The free arm opens with the turn so the advancing thigh clears its hand.
  const balance: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.add(
    context,
    {
      phases,
      start: "start",
      end: "end",
      rise: phases.time("apex"),
      fall: phases.end - phases.time("follow"),
      angles: { [`${lead}UpperArm`]: [0, 12, 0] },
    },
  );
  const launch: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.launch(
    AutoMovieMotionHumanAuthoring.over(based, [trunk, delivery]),
    {
      phases,
      prop: ball,
      sides: [side],
      time: "release",
      aim: {
        type: "angle",
        elevation: 2,
        tolerance: 0,
        target: {
          type: "world",
          transform: { position: target, rotation: floor.turn },
        },
      },
    },
  );
  if (AutoMovieEngineVector3.dot(launch.launches[0]!.velocity, floor.forward) <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: target,
      reason: "the aimed flight must travel forward from the ball's release",
      fix: "place the aim farther ahead of the pitcher",
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      trunk,
      delivery,
      balance,
      launch,
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side,
        shape: "flat",
        start: "release",
      }),
    ],
    decisive: "release",
  });

  function entry(target: IAutoMovieMotionFrameTarget): IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.prepareAt(context, { target })(0);
  }

  function point(outward: number, height: number, forward: number): IAutoMovieVector3 {
    return { x: mirror * outward * arm, y: height * arm, z: forward * arm };
  }

  function foot(footSide: AutoMovieHumanSide, travel: number): IAutoMovieMotionFrameTarget {
    const ball: IAutoMovieMotionHumanFoot.ISocket = AutoMovieMotionHumanFoot.prepareSockets(context, { side: footSide })()[1]!;
    return {
      type: "world",
      transform: {
        position: AutoMovieEngineVector3.addScaled(
          ball.point,
          floor.forward,
          travel,
        ),
        rotation: context.entry.feet[footSide].rotation,
      },
    };
  }
}

/** A staged windmill delivery of a rigid sports ball from ground support. */
interface IWindmillSportBallThrow {
  /** The hand entering with sole custody of the ball. */
  side: AutoMovieHumanSide;
  /** The held sports ball. */
  ball: string;
  /** Lead-foot travel along the entered heading, metres. */
  stride: number;
  /** World point ahead of the pitcher through which the ball's centre passes. */
  target: IAutoMovieVector3;
}

type Instant =
  | "start"
  | "windup"
  | "front"
  | "apex"
  | "plant"
  | "drag"
  | "low"
  | "release"
  | "through"
  | "follow"
  | "end";
