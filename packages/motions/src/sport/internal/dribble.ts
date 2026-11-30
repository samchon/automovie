import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * The seconds from one take of the ball to the next: a stationary dribble near
 * 2 bounces a second, a running one slower, one bounce to a stride (provisional,
 * missing: dribble periods of novice and elite players at a run).
 */
const PERIOD: IAutoMovieMotionHumanVariation.IRange = {
  key: "dribble.period",
  novice: 0.75,
  elite: 0.6,
  unit: "s",
  source: {
    type: "provisional",
    missing: "the bounce period of a running basketball dribble for novice and elite players",
  },
};

/*
 * The seconds the palm rides the ball down before it leaves (provisional,
 * missing: the hand-ball contact time of a running dribble).
 */
const PUSH: IAutoMovieMotionHumanVariation.IRange = {
  key: "dribble.push",
  novice: 0.2,
  elite: 0.16,
  unit: "s",
  source: {
    type: "provisional",
    missing: "the hand-ball contact time of a running basketball dribble",
  },
};

/*
 * The ball's flight from a release to the next take: the period less the push,
 * its own range so the phases read it at the performer's skill.
 */
const FLIGHT: IAutoMovieMotionHumanVariation.IRange = {
  ...PERIOD,
  key: "dribble.flight",
  novice: PERIOD.novice - PUSH.novice,
  elite: PERIOD.elite - PUSH.elite,
};

/*
 * A basketball dribble over a ground walk or run
 * (`IAutoMovieMotionHumanBallSport.IDribble`).
 *
 * The hand that holds the ball rides it down from beside the hip (`TOP`) to
 * below it (`LOW`) and lets it go; the floor bounces it back and the same hand
 * takes it at the top of its rise beside the hip, where the next push begins.
 * Each push is `AutoMovieMotionHumanCustody.launch` with a rebound aim, which
 * solves the push's velocity from where the hand takes the ball back and the
 * ball's restitution, and puts the ball back in the hand then; the hand's path
 * is one `AutoMovieMotionHumanReach.arm` through the places, which move with
 * the body the carrier carries. After the last bounce the hand holds the ball.
 *
 * Its timings are the discipline's ranges (`PERIOD`, `PUSH`), reported in the
 * plan's variations. Events: `push<n>` as the hand takes the ball, `release<n>`
 * as it leaves, `held` after the last bounce.
 */
export const dribble: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBallSport.IDribble> =
  AutoMovieMotionHumanAuthoring.law({
    name: "dribble",
    overlay: true,
    // A dribble keeps its pushes until the ball is held again.
    interrupts: {},
    discipline: { name: "dribble", ranges: [PERIOD, PUSH, FLIGHT] },
    plan: act,
  });

/*
 * The dribble's act.
 * Parameter context: The dribble over its walk or run, the ball in hand.
 * Returns: The act.
 * Refuses a carrier that is no ground walk or run, and a count that is not a
 * positive whole number.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IDribble>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const carrier: typeof context.carrier = context.carrier;
  if (
    (carrier?.name !== "walk" && carrier?.name !== "run") ||
    carrier.support !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "over",
      value: carrier?.name,
      reason: "a dribble bounces the ball beside a body walking or running on the ground",
      fix: "put the dribble over a ground-level walk or run",
    });
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const count: number = HumanBound.whole("count", context.params.count ?? 4);
  const ball: string = context.params.ball;

  // Each bounce: the push from the take to the release, then the ball's
  // flight down and back to the next take; then the hold.
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        ...Array.from({ length: count }, (_: unknown, i: number) => [
          {
            name: `push${i + 1}`,
            length: { type: "range" as const, range: PUSH },
          },
          {
            name: `release${i + 1}`,
            length: { type: "range" as const, range: FLIGHT },
          },
        ]).flat(),
        { name: "held", length: HOLD },
      ],
    });
  const take = (i: number): string => (i > count ? "held" : `push${i}`);

  // The hand's places on the body the carrier carries, in the root's frame
  // (the rig's origin on the floor): below and ahead of the shoulder as the
  // dribble enters, by shares of the arm's length, and out beside the hip, so
  // they scale with the body and keep the elbow bent.
  const shoulder: IAutoMovieVector3 = AutoMovieMotionHumanFrame.relative(
    context,
    {
      target: { type: "link", link: `${side}UpperArm` },
      in: { type: "root" },
      seconds: 0,
    },
  ).position;
  const arm: number = context.body.measure.upperArm + context.body.measure.forearm;
  const outward: number = side === "left" ? 1 : -1;
  const reach = (
    place: IPlace,
    at: string,
  ): IAutoMovieMotionHumanReach.IGoalStage<string> => ({
    type: "goal",
    goal: {
      effector: { type: "hand", side },
      target: {
        type: "offset",
        of: { type: "root" },
        transform: {
          position: {
            x: shoulder.x + outward * OUT,
            y: shoulder.y - place.down * arm,
            z: shoulder.z + place.ahead * arm,
          },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      track: "live",
    },
    at,
  });
  const stages: IAutoMovieMotionHumanReach.Stage<string>[] = [];
  for (let i: number = 1; i <= count; ++i)
    stages.push(reach(LOW, `release${i}`), reach(TOP, take(i + 1)));
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, { phases, side, stages }),
      ...Array.from(
        { length: count },
        (_: unknown, i: number): IAutoMovieMotionHumanAuthoring.IPart =>
          AutoMovieMotionHumanCustody.launch(context, {
            phases,
            prop: ball,
            sides: [side],
            ...(i === 0 ? {} : { from: take(i + 1) }),
            at: `release${i + 1}`,
            aim: { type: "rebound", at: take(i + 2) },
          }),
      ),
    ],
  };
}

/*
 * Seconds the hand settles on the ball after the last bounce (provisional).
 */
const HOLD: number = 0.2;

/*
 * A hand place: how far below and ahead of the shoulder joint, in shares of
 * the arm's length (upper arm and forearm).
 */
interface IPlace {
  down: number;
  ahead: number;
}

/*
 * Where the hand takes the ball, at about the hip's height and ahead of it
 * (0.55 and 0.3 of the arm), and where it lets go, lower with the elbow
 * opening (0.8 and 0.3, 0.85 of the arm from the shoulder, inside the reach
 * a 30 degree elbow bend leaves) (provisional, missing: hand positions of a
 * running dribble).
 */
const TOP: IPlace = { down: 0.55, ahead: 0.3 };
const LOW: IPlace = { down: 0.8, ahead: 0.3 };

/*
 * How far out beside the shoulder joint the hand dribbles, metres, keeping
 * the ball outside the stride (provisional).
 */
const OUT: number = 0.05;
