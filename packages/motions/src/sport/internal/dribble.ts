import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ballCourtSphere } from "./ballCourtSphere";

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
    missing:
      "the bounce period of a running basketball dribble for novice and elite players",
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
 * A provisional place range, a share of the arm or metres, scattered per
 * bounce by `scatter` (coefficient of variation, novice to elite).
 */
function place(
  key: string,
  novice: number,
  elite: number,
  unit: "" | "m",
  missing: string,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key,
    novice,
    elite,
    unit,
    source: { type: "provisional", missing },
    scatter: [0.08, 0.03],
  };
}

/*
 * Where the hand takes the ball, at about the hip's height (0.55 of the arm
 * below the shoulder joint), and where it lets go, lower with the elbow
 * opening (0.8, which with 0.3 ahead is 0.85 of the arm from the shoulder,
 * inside the reach a 30 degree elbow bend leaves); a novice dribbles higher
 * and nearer the body.
 */
const TAKE: IAutoMovieMotionHumanVariation.IRange = place(
  "dribble.take",
  0.5,
  0.55,
  "",
  "the hand's height at the take of a running basketball dribble",
);
const LET_GO: IAutoMovieMotionHumanVariation.IRange = place(
  "dribble.letGo",
  0.75,
  0.8,
  "",
  "the hand's height at the release of a running basketball dribble",
);
const AHEAD: IAutoMovieMotionHumanVariation.IRange = place(
  "dribble.ahead",
  0.25,
  0.3,
  "",
  "how far ahead of the shoulder a running dribble's hand pushes",
);

/*
 * How far out beside the shoulder joint the hand dribbles, metres, keeping
 * the ball outside the stride.
 */
const OUT: IAutoMovieMotionHumanVariation.IRange = place(
  "dribble.out",
  0.03,
  0.06,
  "m",
  "the lateral offset of a running dribble's hand from the shoulder",
);

/*
 * Seconds the hand settles on the ball after the last bounce.
 */
const HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "dribble.hold",
  novice: 0.25,
  elite: 0.2,
  unit: "s",
  source: {
    type: "provisional",
    missing: "the settle time of a hand gathering a dribbled ball",
  },
};

/*
 * A basketball dribble over a ground walk or run
 * (`IAutoMovieMotionHumanBallSport.IDribble`).
 *
 * The hand that holds the ball rides it down from beside the hip (`TAKE`) to
 * below it (`LET_GO`) and lets it go; the floor bounces it back and the same hand
 * takes it at the top of its rise beside the hip, where the next push begins.
 * Each push is `AutoMovieMotionHumanCustody.launch` with a rebound aim, which
 * solves the push's velocity from where the hand takes the ball back and the
 * ball's restitution, and puts the ball back in the hand then; the hand's path
 * is one `AutoMovieMotionHumanReach.arm` through the places, which move with
 * the body the carrier carries. After the last bounce the hand holds the ball.
 *
 * Its timings and the hand's places are the discipline's ranges, read at the
 * performer's skill, scattered per bounce and reported in the plan's
 * variations. Events: `push<n>` as the hand takes the ball, `release<n>`
 * as it leaves, `held` after the last bounce.
 */
export const dribble: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBallSport.IDribble> =
  AutoMovieMotionHumanAuthoring.law({
    name: "dribble",
    overlay: true,
    // A dribble keeps its pushes until the ball is held again.
    interrupts: {},
    discipline: {
      name: "dribble",
      ranges: [PERIOD, PUSH, FLIGHT, TAKE, LET_GO, AHEAD, OUT, HOLD],
    },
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
      reason:
        "a dribble bounces the ball beside a body walking or running on the ground",
      fix: "put the dribble over a ground-level walk or run",
    });
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    context.params.count ?? 4,
  );
  const ball: string = context.params.ball;
  ballCourtSphere(context, ball, [side]);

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
        { name: "held", length: { type: "range" as const, range: HOLD } },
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
  const arm: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  const outward: number = side === "left" ? 1 : -1;
  // Each bounce's places, read at the performer's skill and scattered per
  // bounce (`repeat`), so no two pushes land the same.
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  const read = (
    range: IAutoMovieMotionHumanVariation.IRange,
    repeat: number,
  ): number => {
    const quantified: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range, repeat });
    uses.push(quantified.use);
    return quantified.value;
  };
  const reach = (
    down: IAutoMovieMotionHumanVariation.IRange,
    at: string,
    repeat: number,
  ): IAutoMovieMotionHumanReachGoalStage<string> => ({
    type: "goal",
    goal: {
      // The ball itself is placed, held as the hand took it, and the hand
      // turns as the arm needs: a hand turned to a fixed attitude would swing
      // the held ball round the wrist away from the place the bounce aims at.
      effector: { type: "held", prop: ball },
      tolerance: { rotation: { type: "angle", degrees: 180 } },
      target: {
        type: "offset",
        of: { type: "root" },
        transform: {
          position: {
            x: shoulder.x + outward * read(OUT, repeat),
            y: shoulder.y - read(down, repeat) * arm,
            z: shoulder.z + read(AHEAD, repeat) * arm,
          },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      track: "live",
    },
    at,
  });
  const stages: IAutoMovieMotionHumanReach.IStage<string>[] = Array.from(
    { length: count },
    (_: unknown, i: number): IAutoMovieMotionHumanReach.IStage<string>[] => [
      reach(LET_GO, `release${i + 1}`, 2 * i + 1),
      reach(TAKE, take(i + 2), 2 * i + 2),
    ],
  ).flat();
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      // The dribbling hand stays open and flat, its fingers spread on the
      // ball rather than curled into it (`Custody.launch` leaves the digits
      // to the act).
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        stages,
        shape: "flat",
      }),
      AutoMovieMotionHumanAuthoring.part({ variations: uses }),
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
