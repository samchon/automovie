import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import type { IThrowForm } from "./IThrowForm";
import { stretchedArm } from "./stretchedArm";
import { wristAt } from "./wristAt";

/**
 * The swing of one form of throw, on any body and with either hand.
 *
 * The hand is placed by its palm and brings what it holds, however it was taken, so the
 * palm is behind the thing as it leaves.
 *
 * @param form The throw.
 * @param side The throwing hand.
 * @param props The step of the other foot and the pace.
 * @returns The clock, the arm's swing, the turn of the shoulders and how far the foot steps.
 */
export function throwSwing(
  form: IThrowForm,
  side: AutoMovieHumanSide,
  props: throwSwing.IProps,
): throwSwing.ISwung {
  const { windup, deliver = form.deliver, recover = form.recover } = props;
  const ahead = props.ahead ??
    (form.stride === undefined ? undefined : { shares: { thigh: form.stride, shank: form.stride } });
  const pace = windup === undefined
    ? 1
    : windup / form.windup.reduce((sum, stage) => sum + stage.seconds, 0);
  // The front foot lands as the arm is farthest behind.
  const stages = form.windup.map((stage, index) =>
    ahead !== undefined && index === form.windup.length - 1
      ? { ...stage, at: "plant" }
      : stage,
  );
  const back = stages.at(-1)!.at;
  const toward: 1 | -1 = side === "left" ? 1 : -1;
  const [turned, through] = form.turn;
  return {
    approach: [
      { name: ahead === undefined ? "windup" : "stride", length: stages[0]!.seconds * pace, fixed: true, event: false },
      ...stages.map(({ at }, index): IAutoMovieMotionHumanPhases.IPhase => ({
        name: at, length: index + 1 < stages.length ? stages[index + 1]!.seconds * pace : deliver, fixed: true,
      })),
    ],
    after: [
      { name: "release", length: { type: "part", of: recover, share: 0.4 }, fixed: true },
      { name: "followed", length: { type: "part", of: recover, share: 0.6 }, fixed: true },
    ],
    swing: {
      start: "start", back,
      stages: stages.map(({ at, place }) => ({ type: "goal", start: at, goal: stretchedArm.goal(side, place) })),
      landmark: "wrist",
      point: wristAt(side, stretchedArm.frame(side, form.release)),
      follow: { shares: { forearm: form.follow } },
      end: "end",
    },
    turns: turned === 0 && through === 0 ? [] : [
      AutoMovieMotionHumanTrunk.turn<string>({
        start: "start", end: "release", by: { type: "yaw", degrees: toward * turned },
        rise: { start: "start", end: back }, fall: { start: back, end: "release" },
      }),
      AutoMovieMotionHumanTrunk.turn<string>({
        start: "release", end: "end", by: { type: "yaw", degrees: -toward * through },
        rise: { start: "release", end: "followed" }, fall: { start: "followed", end: "end" },
      }),
    ],
    ...(ahead === undefined ? {} : { ahead }),
  };
}

/** Companion types of {@link throwSwing}. */
export namespace throwSwing {
  export interface IProps {
    /** How far the other foot steps ahead; the form's own step, or none, when absent. */
    ahead?: IAutoMovieMotionFrameTargetProportional.IDistance;

    /** Seconds of the wind-up, of the stroke to the release and of the recovery; the form's own when absent. */
    windup?: number;
    deliver?: number;
    recover?: number;
  }

  export interface ISwung {
    /** The parts up to the release. */
    approach: readonly IAutoMovieMotionHumanPhases.IPhase[];

    /** The parts from the release on. */
    after: readonly IAutoMovieMotionHumanPhases.IPhase[];

    swing: IAutoMovieMotionHumanCustody.ISwing<string>;

    /** The turns of the shoulders. */
    turns: readonly IAutoMovieMotionHumanOperand<string>[];

    /** How far the other foot steps from `stride` to `plant`; both feet stay when absent. */
    ahead?: IAutoMovieMotionFrameTargetProportional.IDistance;
  }
}
