import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArm } from "../../compose/internal/AutoMovieMotionHumanArm";
import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPlaced } from "../../compose/internal/AutoMovieMotionHumanPlaced";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { releasePlan } from "../../throwing/internal/releasePlan";
import { ballCourtSphere } from "./ballCourtSphere";

/*
 * A downward court push over a ground walk or run. The first push opens the
 * ball's sole holding hand. A later push meets the rising ball from an earlier
 * push of the same performer and publishes a new flight at its frame.
 */
export const dribblePush: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBallSport.IDribblePush> =
  {
    name: "dribblePush",
    // A push keeps its authored grip and contact window.
    interrupts: {},
    overlay: true,
    plan(context: Context): IAutoMovieMotionHumanActionPlan {
      const carrier: Context["carrier"] = context.carrier;
      if (
        (carrier?.name !== "walk" && carrier?.name !== "run") ||
        carrier.support !== undefined
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "over",
          value: carrier?.name,
          reason: "dribblePush needs a walk or run on the ground",
          fix: "put dribblePush over a ground-level walk or run",
        });
      if (context.params.velocity.y >= 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "velocity",
          value: context.params.velocity,
          reason: "a court push requires a downward world velocity",
          fix: "give metres per second with a negative vertical component",
        });

      return context.params.incoming === undefined
        ? startDribble(context)
        : continueDribble(context, context.params.incoming);
    },
  };

type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IDribblePush>;
type Sphere = NonNullable<IAutoMovieMotionPropLaunch["sphere"]>;

/*
 * The prior hold carries the ball until the existing opening-hand release.
 * The staged flight supplies the authored downward speed and uses the stock
 * ball's sphere, with its exact held orientation at the handoff.
 */
function startDribble(context: Context): IAutoMovieMotionHumanActionPlan {
  const ball: string = context.params.ball;
  const hand: AutoMovieHumanSide = context.params.hand ?? "right";
  const other: AutoMovieHumanSide = hand === "left" ? "right" : "left";
  if (context.entry.holds[other] === ball)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "hand",
      value: hand,
      reason: "the first push opens the ball's sole holding hand",
      fix: "establish a one-hand hold before starting the dribble",
    });
  const { reader, sphere }: ballCourtSphere.IResult = ballCourtSphere(
    context,
    ball,
    [hand],
  );
  if (reader.prop.body?.drag !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "the court push expects a portable sphere without drag",
      fix: "use a stock spherical court ball",
    });

  const plan: IAutoMovieMotionHumanActionPlan = releasePlan(
    { ...context, params: { prop: ball, hand } },
    true,
  );
  const launch: IAutoMovieMotionPropLaunch = plan.launches![0]!;
  return {
    ...plan,
    launches: [
      {
        ...launch,
        point: reader.frame(context.start + launch.seconds).position,
        velocity: { ...context.params.velocity },
        sphere,
      },
    ],
  };
}

/*
 * Read the preceding native flight at the proposed time. The arm comes above
 * that actual sphere and follows the pushed ball down briefly. The new launch
 * owns no hold.
 */
function continueDribble(
  context: Context,
  incoming: IAutoMovieMotionHumanBallSport.IDribbleIncoming,
): IAutoMovieMotionHumanActionPlan {
  const ball: string = context.params.ball;
  const hand: AutoMovieHumanSide = context.params.hand ?? "right";
  const velocity: IAutoMovieVector3 = context.params.velocity;
  const source: IAutoMovieMotionHumanPlacedAction = context.action(
    incoming.from,
  );
  const launches: IAutoMovieMotionPropLaunch[] | undefined =
    source.plan.launches?.filter(
      (each: IAutoMovieMotionPropLaunch): boolean => each.prop === ball,
    );
  const prior: IAutoMovieMotionPropLaunch | undefined = launches?.[0];
  if (
    source.name !== dribblePush.name ||
    source.subject !== context.subject ||
    launches?.length !== 1 ||
    prior?.sphere === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "incoming",
      value: incoming.from,
      reason:
        "the anchor must name this performer's preceding push of the same ball",
      fix: "name the preceding dribblePush anchor",
    });

  const releaseAt: number = source.start + prior.seconds;
  const at: number = releaseAt + incoming.seconds;
  const contact: number = at - context.start;
  if (
    incoming.seconds <= 0 ||
    contact <= 0 ||
    releaseAt < source.entryTime ||
    releaseAt > source.end
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "incoming",
      value: incoming.seconds,
      reason: "the palm must meet an earlier placed launch inside this action",
      fix: "place the touch after its anchored release with enough lead for the arm",
    });

  const reader: IAutoMovieMotionHumanPropReader = context.prop(ball);
  const earlier: number = at - Math.min(1e-4, incoming.seconds / 2);
  const approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =
    reader.flightApproach?.(at, earlier);
  const current: IAutoMovieVector3 | undefined =
    approach === undefined ? undefined : centre(approach.frame, prior.sphere);
  if (
    approach?.launch !== prior ||
    current === undefined ||
    current.y <= centre(approach.before, prior.sphere).y
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "ball",
      value: ball,
      reason: "the anchored ball is not rising at the placed palm touch",
      fix: "use an unobstructed rebound and place the palm while the ball is rising",
    });

  // Each provisional 80 ms follow/recover window scales with effective tempo.
  const follow: number = 0.08 * (context.tempo ?? 1);
  const clock: IAutoMovieMotionClock = motionClock.sequence([
    { name: "gather", seconds: contact },
    { name: "push", seconds: follow },
    { name: "recover", seconds: follow },
  ]);
  const palm: IAutoMovieVector3 = {
    ...current,
    y: current.y + prior.sphere.radius,
  };
  // The palm holds the ball only at the touch, its launch: the hold ends there
  // and the return starts from the contact.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: contact,
    relax: contact,
    end: clock.duration,
  };
  const planned: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: AutoMovieMotionHumanBase.under(context, clock.duration),
    clock,
    contact: "push",
    primitives: AutoMovieMotionHumanPlaced.arm({
      body: context.body,
      side: hand,
      from: 0,
      to: clock.duration,
      span,
      rest: AutoMovieMotionHumanArm.angles(context.entry.pose, hand),
      together: AutoMovieMotionHumanArm.together(
        context.handover,
        true,
        context.tempo,
      ),
      weight: motionClock.prepareEnvelope(
        clock,
        ["gather", "push"],
        ["recover", "end"],
      ),
      bend: "forward",
      // The palm presses the ball through its centre from above: its contact
      // may move round the ball within the palm's covering band, its normal
      // the ball's there (`sphere`), and the fingers forward is only how the
      // hand is turned, which the arm planner may turn either way. The ball
      // leaves the palm at the contact, its launch, so the return after it
      // holds no frame of the hand.
      roll: true,
      sphere: { radius: prior.sphere.radius, until: contact },
      place: (
        posture: IAutoMovieMotionHumanPosture,
      ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
        // The palm meets the ball on its top at the touch.
        return {
          point: palm,
          facing: { x: 0, y: -1, z: 0 },
          forward: HumanFrame.point(
            { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
            { x: 0, y: 0, z: 1 },
          ),
        };
      },
    }),
  });
  return {
    ...planned,
    launches: [
      {
        prop: ball,
        seconds: contact,
        point: approach.frame.position,
        rotation: approach.frame.rotation,
        velocity: { ...velocity },
        sphere: prior.sphere,
        touching: [hand],
        continues: prior,
      },
    ],
  };
}

function centre(
  frame: IAutoMovieRigidTransform,
  sphere: Sphere,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
  );
}
