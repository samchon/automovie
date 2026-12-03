import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRepeat,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

/** Play action templates. */
export namespace AutoMovieMotionHumanPlay {
  /** The sign a player reveals on the shared count. */
  export type Sign = "rock" | "paper" | "scissors";

  /** One player's inputs for a round. */
  export interface IRockPaperScissors {
    /** The free hand that presents the sign. */
    side: AutoMovieHumanSide;
    /** The sign selected before preparing the round. */
    sign: Sign;
    /** Seconds per beat, shared with the other player. */
    beat: number;
    /** Seconds both players show their signs before recovering. */
    hold: number;
    /** Degrees of elbow flexion added to the entry pose for the ready fist. */
    flexion: number;
    /** Additional elbow flexion in degrees at each pump's peak. */
    pump: number;
  }

  /**
   * Pump a fist three times, then show a selected rock-paper-scissors sign.
   *
   * Face the other player at entry. Start both players together with the same
   * beat and hold. Preparation takes one beat. The fist pumps on three beats,
   * then the fourth presents the sign. `reveal` marks the fully formed sign and
   * `relax` starts the return to entry. The entry feet or seat stay planted.
   *
   * The caller selects each player's sign and adjudicates the round. Skill
   * and seed leave the count and sign unchanged. The finger angles stage the
   * rulebook's signs and are provisional. A gesture may cut in from `relax`.
   *
   * @param context One player, the selected sign and the shared timing.
   * @returns The player's plan with three pump cues and `reveal` decisive.
   * @throws {AutoMovieMotionHumanRefusal} On an unsupported entry or an
   *   occupied hand, nonpositive timing, or a refused digit pose.
   * @see https://wrpsa.com/rules
   * @see https://github.com/samchon/automovie/issues/3350
   * @mechanics delegated
   */
  export function rockPaperScissors(
    context: IAutoMovieMotionHumanActionContext<IRockPaperScissors>,
  ): IAutoMovieMotionHumanPrepared {
    const { side, sign, flexion, pump } = context.params;
    AutoMovieMotionHumanEntry.base(context, ["standing", "seated"]);
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
    const beat: number = AutoMovieMotionHumanRefusal.Bound.above(
      "beat",
      context.params.beat,
      0,
      "s",
    );
    const hold: number = AutoMovieMotionHumanRefusal.Bound.above(
      "hold",
      context.params.hold,
      0,
      "s",
    );
    const phases: IAutoMovieMotionHumanPhases<
      | "start"
      | "prepare"
      | "pump1"
      | "pump2"
      | "pump3"
      | "present"
      | "reveal"
      | "relax"
      | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: beat, fixed: true, event: false },
        { name: "pump1", length: beat, fixed: true },
        { name: "pump2", length: beat, fixed: true },
        { name: "pump3", length: beat, fixed: true },
        { name: "present", length: beat, fixed: true, event: false },
        { name: "reveal", length: hold, fixed: true },
        { name: "relax", length: beat, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanPose.add(context, {
          phases,
          start: "start",
          end: "end",
          rise: beat,
          fall: beat,
          angles: { [`${side}LowerArm`]: [flexion, 0, 0] },
        }),
        ...PUMPS.map(([start, end]) =>
          AutoMovieMotionHumanRepeat.of(context, {
            phases,
            start,
            end,
            count: 1,
            stroke: {
              type: "joint",
              angles: { [`${side}LowerArm`]: [pump, 0, 0] },
            },
          }),
        ),
        AutoMovieMotionHumanHand.sequence(context, {
          phases,
          side,
          keys: [
            { time: "pump1", digits: SIGNS.rock, stop: true },
            { time: "present", digits: SIGNS.rock, stop: true },
            { time: "reveal", digits: SIGNS[sign], stop: true },
            { time: "relax", digits: SIGNS[sign], stop: true },
          ],
          back: "end",
        }),
      ],
      decisive: "reveal",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "gesture", window: "fromRelax", blend: "smooth" }],
      }),
    });
  }
}

/** One cycle per beat keeps both players' pump timing on the shared clock. */
const PUMPS = [
  ["pump1", "pump2"],
  ["pump2", "pump3"],
  ["pump3", "present"],
] as const;

/** Straight fingers, in clinical degrees. */
const OPEN: IAutoMovieMotionHumanHandSequencePose["flexion"] = [0, 0, 0];
/** Provisional fold at the knuckle, middle joint and tip. */
const FOLDED: IAutoMovieMotionHumanHandSequencePose["flexion"] = [55, 65, 50];
/** Provisional thumb fold over the closed fingers. */
const THUMB: IAutoMovieMotionHumanHandSequencePose["flexion"] = [0, 30, 30];
/** The three rulebook signs as direct digit keys. */
const SIGNS: Readonly<
  Record<
    AutoMovieMotionHumanPlay.Sign,
    readonly IAutoMovieMotionHumanHandSequencePose[]
  >
> = {
  rock: [
    { type: "pose", digit: "thumb", flexion: THUMB },
    { type: "pose", digit: "index", flexion: FOLDED },
    { type: "pose", digit: "middle", flexion: FOLDED },
    { type: "pose", digit: "ring", flexion: FOLDED },
    { type: "pose", digit: "little", flexion: FOLDED },
  ],
  paper: [
    { type: "pose", digit: "thumb", flexion: OPEN },
    { type: "pose", digit: "index", flexion: OPEN },
    { type: "pose", digit: "middle", flexion: OPEN },
    { type: "pose", digit: "ring", flexion: OPEN },
    { type: "pose", digit: "little", flexion: OPEN },
  ],
  scissors: [
    { type: "pose", digit: "thumb", flexion: THUMB },
    { type: "pose", digit: "index", flexion: OPEN, spread: -10 },
    { type: "pose", digit: "middle", flexion: OPEN, spread: 10 },
    { type: "pose", digit: "ring", flexion: FOLDED },
    { type: "pose", digit: "little", flexion: FOLDED },
  ],
};
