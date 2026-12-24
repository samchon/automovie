import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { bothKnees } from "../exercise/shapes/bothKnees";
import type { ITeamArm } from "./ITeamArm";
import type { ITeamPlace } from "./ITeamPlace";
import type { ITeamSeconds } from "./ITeamSeconds";
import { TEAM_STROKES } from "./TEAM_STROKES";
import type { TeamStrokeKind } from "./TeamStrokeKind";
import { stretchedArm } from "./stretchedArm";

/**
 * The posture beats, the hands and the pace of one named team ball skill, on any body.
 *
 * @param props The skill, the playing hand, the held or struck ball and the pace.
 * @returns What a planted stroke plays: its beats, its recovery and its arms.
 */
export function teamStroke(props: teamStroke.IProps): teamStroke.IStroke {
  const { kind, hand = "right", prop, ball } = props;
  const move = TEAM_STROKES[kind];
  const seconds: ITeamSeconds = { ...move.seconds, ...props.seconds };
  const other = AutoMovieMotionHumanSide.other(hand);
  const place = ({ beside, ...rest }: ITeamPlace): stretchedArm.IPlace =>
    ({ ...rest, ...(beside === undefined ? {} : { beside: prop ?? 1 }) });
  const arm = (
    side: AutoMovieHumanSide,
    { elbow, ready, stroke, finish }: ITeamArm,
  ) =>
    AutoMovieMotionHumanReach.arm(stretchedArm(side, {
      elbow,
      // A hand that holds the ball keeps its grip until the ball is gone.
      ...(prop === undefined ? { shape: "flat" } : {}),
      places: kind === "dribble"
        // Every push raises the hand again before it goes down.
        ? [{ ...place(ready), start: "strokeStart" }, { ...place(stroke), start: "stroke" }]
        : [
            { ...place(ready), start: "ready", end: "strokeStart" },
            ...(finish === undefined
              ? [{ ...place(stroke), start: "stroke", end: "relax" }]
              : [{ ...place(stroke), start: "stroke" }, { ...place(finish), start: "strokeEnd", end: "relax" }]),
          ],
    }));
  const set: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: move.pitch[0],
    joints: bothKnees(move.knees[0]),
  };
  const played: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: move.pitch[1],
    joints: bothKnees(move.knees[1]),
  };
  const toward: 1 | -1 = hand === "left" ? 1 : -1;
  const operands: IAutoMovieMotionHumanOperand<string>[] = [];
  if (move.turn !== undefined) {
    const [back, through] = move.turn;
    operands.push(
      AutoMovieMotionHumanTrunk.turn({
        start: "start",
        end: "stroke",
        by: { type: "yaw", degrees: toward * back },
        rise: { start: "start", end: "ready" },
        fall: { start: "strokeStart", end: "stroke" },
      }),
      AutoMovieMotionHumanTrunk.turn({
        start: "stroke",
        end: "end",
        by: { type: "yaw", degrees: -toward * through },
        rise: { start: "stroke", end: "strokeEnd" },
        fall: { start: "relax", end: "end" },
      }),
    );
  }
  operands.push(arm(hand, move.hand));
  if (move.other !== undefined)
    operands.push(arm(other, move.other === "same" ? move.hand : move.other));
  // The palm sends the ball off where it meets it. A ball elsewhere is refused.
  if (ball !== undefined)
    operands.push(AutoMovieMotionHumanCustody.strike<string>({
      prop: ball.prop, effector: { type: "hand", side: hand, surface: "palm" },
      time: "stroke", contact: "sphere", aim: { type: "velocity", velocity: ball.velocity },
    }));
  return {
    beats: {
      ready: { seconds: seconds.gather, posture: set },
      strokeStart: { seconds: seconds.pause, posture: set },
      stroke: { seconds: seconds.attack, posture: played },
      strokeEnd: { seconds: seconds.follow, posture: played },
      relax: { seconds: seconds.hold, posture: played },
    },
    recovery: seconds.recover,
    operands,
  };
}

/** Companion types of {@link teamStroke}. */
export namespace teamStroke {
  /** The instants of a planted stroke. */
  export type Instant = "ready" | "strokeStart" | "stroke" | "strokeEnd" | "relax";

  export interface IProps {
    /** The skill. */
    kind: TeamStrokeKind;

    /** The playing hand, of a skill of one hand. */
    hand?: AutoMovieHumanSide;

    /** The ball the hands hold and let go. */
    prop?: string;

    /** The free ball the palm hits, with its way out in world metres per second. */
    ball?: { prop: string; velocity: IAutoMovieVector3 };

    /** The pace, in place of the skill's own; each part alone. */
    seconds?: Partial<ITeamSeconds>;
  }

  export interface IStroke {
    /** The body at each instant, and the seconds that lead to it. */
    beats: Readonly<Record<Instant, {
      seconds: number;
      posture: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
    }>>;

    /** Seconds back to the stand. */
    recovery: number;

    /** What the trunk and the arms do, over the planted feet. */
    operands: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}
