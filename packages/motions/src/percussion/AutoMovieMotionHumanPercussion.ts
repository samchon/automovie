import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCymbalStrike,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideDrumStrike,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanVariation,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";
import { AutoMovieMotionHumanObject } from "../perform";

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
   */
  export function cymbalStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCymbalStrike>,
  ): IAutoMovieMotionHumanPrepared {
    const { cymbal, hand, stick }: IAutoMovieMotionHumanCymbalStrike =
      context.params;
    return fullStroke(context, {
      hand,
      stick,
      prop: cymbal,
      site: "edge",
      axis: "cymbal",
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
   */
  export function sideDrumStrike(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike>,
  ): IAutoMovieMotionHumanPrepared {
    const { drum, hand, stick }: IAutoMovieMotionHumanSideDrumStrike =
      context.params;
    return fullStroke(context, {
      hand,
      stick,
      prop: drum,
      site: "head",
      axis: "drum",
    });
  }
}

/** The site and input axis selected by a percussion row. */
interface IFullStroke {
  hand: AutoMovieHumanSide;
  stick: string;
  prop: string;
  site: "edge" | "head";
  axis: "cymbal" | "drum";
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

/** Prepare the shared raised, contact, rebound and entry keys. */
function fullStroke(
  context: IAutoMovieMotionHumanActionContext,
  { hand, stick, prop, site, axis }: IFullStroke,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.held(context, {
    prop: stick,
    side: hand,
    axis: "stick",
  });
  AutoMovieMotionHumanRefusal.unwrap(
    AutoMovieMotionHumanObject.check(context, {
      prop: stick,
      sites: ["grip", "face"],
    }),
    "stick",
  );
  AutoMovieMotionHumanRefusal.unwrap(
    AutoMovieMotionHumanObject.check(context, { prop, kind: "fixture" }),
    axis,
  );
  AutoMovieMotionHumanObject.site(context, {
    prop,
    site,
    axis,
    kinds: ["surface"],
  });
  const surface: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: prop, site },
    })(0),
  };
  if (!AutoMovieMotionHumanFrame.prepareLevel(context, { target: surface })(0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis,
      value: prop,
      reason: `the ${site} must face up at the start of the stroke`,
      fix: `stage the ${axis} with its ${site} level`,
    });

  const height: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: HEIGHT });
  const raised: IAutoMovieMotionFrameTargetOffset = {
    type: "offset",
    of: surface,
    transform: {
      position: { x: 0, y: height.value, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const face: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: stick,
    site: "face",
  };
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: hand === "left" ? "leftArm" : "rightArm",
    side: hand,
    target: raised,
    effector: face,
  })(0).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "raise",
          length: { type: "transport", reach: travel },
          event: false,
        },
        { name: "ready", length: { type: "transport", reach: height.value } },
        { name: "contact1", length: { type: "transport", reach: height.value } },
        { name: "recover", length: { type: "transport", reach: travel } },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, uses: [height.use, ...(phases.uses ?? [])] },
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: hand,
        stages: [
          {
            type: "goal",
            start: "ready",
            goal: { effector: face, target: raised, align: "contact" },
          },
          {
            type: "goal",
            start: "contact1",
            goal: { effector: face, target: surface, align: "contact" },
          },
          {
            type: "goal",
            start: "recover",
            goal: { effector: face, target: raised, align: "contact" },
          },
        ],
        back: "end",
      }),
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
