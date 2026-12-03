import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCymbalStrike,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideDrumStrike,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanInstrumentStroke,
} from "../authoring";

/** Single strokes on staged percussion instruments. */
export namespace AutoMovieMotionHumanPercussion {
  /**
   * Raise a held stick, touch the near edge of a mounted cymbal and rebound.
   *
   * Stage the cymbal as a stationary fixture with its `edge` level and within
   * reach. Enter holding the stick by `grip` with its `face` available. The
   * hand keeps the grip while the stick returns to its entry pose. Sync
   * `contact1` to the musical cue. The arm keys come to rest at `ready`,
   * `contact1` and `recover`.
   *
   * @param context The cymbal and stick subjects and the holding hand.
   * @returns The prepared full stroke, decisive at `contact1`.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `stick` for missing
   *   custody or stick sites, or on `cymbal` for a missing fixture or level
   *   edge. The arm reach also refuses an infeasible stroke.
   * @see https://zenodo.org/records/21360429
   * @mechanics delegated
   */
  export function cymbalStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCymbalStrike>,
  ): IAutoMovieMotionHumanPrepared {
    const { cymbal, hand, stick }: IAutoMovieMotionHumanCymbalStrike =
      context.params;
    const { phases, arm }: AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan =
      AutoMovieMotionHumanInstrumentStroke.stickStroke(context, {
        hand,
        stick,
        prop: cymbal,
        site: "edge",
        axis: "cymbal",
        height: HEIGHT,
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        arm,
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: stick,
          sides: [hand],
          start: "start",
          end: "end",
        }),
      ],
      decisive: "contact1",
    });
  }

  /**
   * Raise a held stick, touch the side drum's batter head and rebound.
   *
   * Stage the drum as a stationary fixture with its `head` level and within
   * reach. Enter holding the stick by `grip` with its `face` available. The
   * arm comes to rest at contact and revisits its raised key before returning
   * to entry. The grip stays closed. Sync `contact1` to the musical cue.
   *
   * @param context The drum and stick subjects and the holding hand.
   * @returns The prepared `ready`, `contact1` and `recover` keys, decisive at
   *   `contact1`.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `stick` for missing
   *   custody or stick sites, or on `drum` for a missing fixture or level
   *   head. The arm reach also refuses an infeasible stroke.
   * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
   * @mechanics delegated
   */
  export function sideDrumStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike>,
  ): IAutoMovieMotionHumanPrepared {
    const { drum, hand, stick }: IAutoMovieMotionHumanSideDrumStrike =
      context.params;
    const { phases, arm }: AutoMovieMotionHumanInstrumentStroke.IStickStrokePlan =
      AutoMovieMotionHumanInstrumentStroke.stickStroke(context, {
        hand,
        stick,
        prop: drum,
        site: "head",
        axis: "drum",
        height: HEIGHT,
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        arm,
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: stick,
          sides: [hand],
          start: "start",
          end: "end",
        }),
      ],
      decisive: "contact1",
    });
  }
}

/** The provisional face height and skill-dependent amplitude scatter. */
const HEIGHT: IAutoMovieMotionHumanVariation.IRange = {
  key: "stickStrike.height",
  novice: 0.25,
  elite: 0.25,
  unit: "m",
  source: {
    type: "provisional",
    missing: "a measured stick-tip height of a snare full stroke",
  },
  // Bril et al. (2010) motivates the decline in scatter with tool-use skill.
  scatter: [0.12, 0.03],
};
