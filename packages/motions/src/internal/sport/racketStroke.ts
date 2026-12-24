import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanRacketStroke,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { bothKnees } from "../exercise/shapes/bothKnees";
import { sided } from "../social-act/sided";
import type { IRacketMark } from "./IRacketMark";
import type { IRacketSeconds } from "./IRacketSeconds";
import { RACKET_STROKES } from "./RACKET_STROKES";

/**
 * Play one stroke of a racket sport on any body.
 *
 * The racket is set, goes back, and swings forward through the ball to the end of its
 * follow-through. Its places are stated for the hand, so a longer racket moves its head
 * farther and the arm alike.
 *
 * @param props The stroke, the racket, the ball and the pace.
 * @returns The stroke, decided at `stroke`. It ends standing.
 */
export function racketStroke(
  props: racketStroke.IProps,
): IAutoMovieMotionHumanPlay {
  const { kind, hand: side, implement, ball, manner } = props;
  const move = RACKET_STROKES[kind];
  const seconds: IRacketSeconds = { ...move.seconds, ...props.seconds };
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const half: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: seconds.swing,
    share: 0.5,
  };
  // A racket lies in the hand with the palm behind it: its handle faces the palm, and a
  // hand without one takes the same place with its own palm.
  const effector: IAutoMovieMotionHumanEffector = implement === undefined
    ? { type: "hand", side, surface: "grip" }
    : { type: "held", prop: implement, site: "grip" };
  const outward: 1 | -1 = implement === undefined ? 1 : -1;
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "shoulder",
    side,
  };
  const vector = (
    [x, y, z]: IRacketMark["hand"],
    sign: number = 1,
  ): IAutoMovieVector3 =>
    ({ x: sign * out * x, y: sign * y, z: sign * z });
  const at = (
    { hand: [x, y, z], head, palm }: IRacketMark,
  ): IAutoMovieMotionFrameTargetProportional => ({
    type: "proportional",
    of: shoulder,
    axes: "heading",
    x: arm(out * x),
    y: arm(y),
    z: arm(z),
    facing: { z: vector(head), y: vector(palm, outward) },
  });
  const goal = (mark: IRacketMark) =>
    ({ effector, target: at(mark), align: "frame", track: "live" }) as const;
  const [back, through] = move.turn;
  const swing: IAutoMovieMotionHumanOperand<string>[] = [
    AutoMovieMotionHumanTrunk.bow({
      angle: move.bow, start: "start", end: "end",
      rise: { start: "start", end: "ready" }, fall: { start: "relax", end: "end" },
    }),
    // The shoulders lead the arm: they are in front again as the ball is met.
    AutoMovieMotionHumanTrunk.turn({
      start: "start", end: "stroke", by: { type: "yaw", degrees: out * back },
      rise: { start: "start", end: "ready" }, fall: { start: "strokeStart", end: "stroke" },
    }),
    ...(through === 0 ? [] : [AutoMovieMotionHumanTrunk.turn<string>({
      start: "stroke", end: "end", by: { type: "yaw", degrees: -out * through },
      rise: { start: "stroke", end: "strokeEnd" }, fall: { start: "relax", end: "end" },
    })]),
    AutoMovieMotionHumanReach.arm<string>({
      side, start: "start", back: "end", recourse: [],
      ...(implement === undefined ? { shape: "fist" } : {}),
      stages: [
        { type: "goal", start: "ready", end: "ready", goal: goal(move.ready) },
        // @todo Waits for `course`, one path through all marks of a stage: a reach refuses it
        //   today. A path from the back through the contact to the finish, at rest at its ends
        //   and fastest at the ball, then replaces these three goals, which rest at each mark.
        { type: "goal", start: "strokeStart", end: "strokeStart", goal: goal(move.back) },
        { type: "goal", start: "stroke", end: "stroke", goal: goal(move.contact) },
        { type: "goal", start: "strokeEnd", end: "relax", goal: goal(move.finish) },
      ],
    }),
    // The strings send the ball off where they meet it. A ball elsewhere is refused.
    ...(ball === undefined || implement === undefined ? [] : [AutoMovieMotionHumanCustody.strike<string>({
      prop: ball.prop, hand: side, effector: { type: "held", prop: implement, site: "face" },
      time: "stroke", contact: "sphere", aim: { type: "velocity", velocity: ball.velocity },
    })]),
  ];
  return {
    name: "racket",
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "support", name: "steps" },
      parts: [{ type: "inputs", name: "swing", over: ["base"], chained: true }],
      policy: { decisive: "stroke", family: kind },
    },
    binding: {
      timing: {
        phases: [
          {
            name: "gather",
            length: { type: "part", of: seconds.set, share: 0.3 },
            fixed: true,
            event: false,
          },
          {
            name: "step",
            length: { type: "part", of: seconds.set, share: 0.7 },
            fixed: true,
            event: false,
          },
          { name: "ready", length: seconds.back, fixed: true },
          { name: "strokeStart", length: half, fixed: true },
          { name: "stroke", length: half, fixed: true },
          { name: "strokeEnd", length: seconds.hold, fixed: true },
          { name: "relax", length: seconds.recover, fixed: true },
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operands: {
        steps: AutoMovieMotionHumanBase.support<string>({
          contacts: (["left", "right"] as const).flatMap((foot): Contact[] => {
            const effect = { type: "foot", side: foot } as const;
            const stepping = move.step?.foot === "racket"
              ? side
              : AutoMovieMotionHumanSide.other(side);
            if (move.step === undefined || foot !== stepping)
              return [{ effector: effect }];
            const { ahead } = move.step;
            const home: IAutoMovieMotionFrameTarget = {
              type: "site",
              site: sided("sole", foot),
            };
            return [
              { effector: effect, end: "step" },
              {
                effector: effect,
                start: "ready",
                end: "relax",
                lift: STEP_LIFT,
                target: {
                  type: "proportional",
                  of: home,
                  axes: "heading",
                  z: { shares: { thigh: ahead, shank: ahead } },
                },
              },
              { effector: effect, start: "end", target: home, lift: STEP_LIFT },
            ];
          }),
          keys: [
            { time: "start", posture: "entered", stop: true },
            { time: "ready", posture: { joints: bothKnees(move.knees[0]) } },
            { time: "stroke", posture: { joints: bothKnees(move.knees[1]) } },
            { time: "relax", posture: { joints: bothKnees(move.knees[1]) } },
            { time: "end", posture: "entered", stop: true },
          ],
          ends: "standing",
        }),
      },
      groups: { swing },
    },
  };
}

/** Companion types of {@link racketStroke}. */
export namespace racketStroke {
  export interface IProps {
    /** The stroke. */
    kind: AutoMovieMotionHumanRacketStroke;

    /** The hand that swings. */
    hand: AutoMovieHumanSide;

    /** The racket this hand already holds; a rehearsal with an empty hand when absent. */
    implement?: string;

    /**
     * The ball or shuttle the strings send off as they meet it, with its way out in world
     * metres per second. It must be where the stroke meets it. None when absent.
     */
    ball?: { prop: string; velocity: IAutoMovieVector3 };

    /** The pace, in place of the stroke's own; each part alone. */
    seconds?: Partial<IRacketSeconds>;

    /** The quality of the stroke; none when absent. */
    manner?: IAutoMovieMotionManner;
  }
}

type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;

/** Metres a foot clears the floor on its way into the step and back. */
const STEP_LIFT = 0.04;

function arm(share: number): IAutoMovieMotionFrameTargetProportional.IDistance {
  return { shares: { upperArm: share, forearm: share } };
}
