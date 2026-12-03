import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanInstrumentStroke,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanTrace,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";
import { AutoMovieMotionHumanObject } from "../perform";

/** Conducting and bowed-string action templates. */
export namespace AutoMovieMotionHumanMusic {
  /**
   * Conduct a metered figure with a baton already in one hand.
   *
   * The figure lies in the performer's frontal plane. The tip passes the
   * ictuses on the beats, with a raised waypoint halfway between successive
   * ictuses. The figure follows Rudolf, The Grammar of Conducting, 3rd ed.
   * (1995). Its dimensions and rebound height are provisional staging values.
   *
   * At a fixed tempo the opening and recovery each take one beat period.
   * A locked track must supply every beat and leave a positive opening span.
   * The final interval of the locked track times the recovery. Ictuses emit
   * `beat.1` onward. `strokeStart` names the first and `strokeEnd` the
   * last. The baton returns to its entry point and stays in the entered grip.
   * Cuts may start at `strokeEnd` and preserve the grip.
   *
   * @param context The held baton with its `tip` site, meter and music cues.
   * @returns A prepared figure with the first ictus decisive.
   * @throws {AutoMovieMotionHumanRefusal} For an unavailable grip or tip,
   *   a nonpositive opening, an invalid clock, or an unreachable trace key.
   * @mechanics delegated
   */
  export function conduct(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { baton, meter }: IAutoMovieMotionHumanConduct.IParams = context.params;
    const { phases, side, path, ratios }: AutoMovieMotionHumanInstrumentStroke.IBeatFigurePlan =
      AutoMovieMotionHumanInstrumentStroke.beatFigure(context, {
        ...context.params,
        ictuses: FIGURES[meter],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "start",
          end: "end",
          effector: { type: "held", prop: baton, site: "tip" },
          frame: { type: "root" },
          path,
          ratios,
        }),
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: baton,
          sides: [side],
          start: "start",
          end: "end",
        }),
      ],
      family: "conduct",
      decisive: "strokeStart",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "any",
            window: { start: "strokeEnd", end: 1 },
            blend: "deliberate",
            keep: ["grip"],
          },
        ],
      }),
    });
  }

  /**
   * Draw one right-handed open-string stroke on a staged violin.
   *
   * The violin uses the archetype's outer-string bar convention. The bow's
   * `hairFrog` frame has +Z toward `hairTip` and +Y out from the hair.
   * The reach turns the hair across the selected string and lowers it onto
   * the sounding point near the bridge. The trace then moves the hair from
   * 18% to 42% of its length on a down-bow, or in reverse on an up-bow.
   * The line across the string follows Schoonderwaldt (2010). The chosen
   * hair range, tilt and clearances are provisional.
   *
   * `contact` is decisive. The score fixes the interval from `contact`
   * to `lift`. Skill varies the time to lift clear after the stroke.
   * The right hand retains the bow after the act.
   *
   * @param context The entered grip, fixed violin, selected outer string
   *   and stroke direction and duration.
   * @returns A prepared reach, stroke and lift over the entered base.
   * @throws {AutoMovieMotionHumanRefusal} For the wrong grip, a missing
   *   fixture, string or hair site, degenerate lengths, a nonpositive
   *   stroke or arm goals the performer cannot reach.
   * @see https://doi.org/10.3813/AAA.918314
   * @mechanics delegated
   */
  export function bowViolin(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams>,
  ): IAutoMovieMotionHumanPrepared {
    const {
      bow,
      violin,
      string,
      direction,
    }: IAutoMovieMotionHumanBowViolinParams = context.params;
    AutoMovieMotionHumanEntry.held(context, {
      prop: bow,
      side: "right",
      axis: "bow",
    });
    AutoMovieMotionHumanRefusal.Bound.within(
      "bow holders",
      AutoMovieMotionHumanEntry.holding(context, bow).length,
      1,
      1,
      "hands",
    );
    const stroke: number = AutoMovieMotionHumanRefusal.Bound.above(
      "duration",
      context.params.duration ?? 1,
      0,
      "s",
    );
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanObject.check(context, {
        prop: violin,
        kind: "fixture",
      }),
      "violin",
    );
    const frame: IAutoMovieMotionFrameTargetSite & { entity: string } = {
      type: "site",
      entity: violin,
      site: string,
    };
    const { ready, contact, approach: travel, path }: AutoMovieMotionHumanInstrumentStroke.IBowHairPlan =
      AutoMovieMotionHumanInstrumentStroke.bowHair(context, {
        bow,
        string: frame,
        tilt: BOW_TILT[string],
        sounding: -0.4,
        travel: BOW_TRAVEL[direction ?? "down"],
        clearance: 0.035,
      });
    const phases: IAutoMovieMotionHumanPhases<BowInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "approach",
            length: {
              type: "aimed",
              reach: travel,
              target: 0.03,
            },
            event: false,
          },
          { name: "ready", length: 0.2, fixed: true },
          { name: "contact", length: stroke, fixed: true },
          { name: "lift", length: { type: "range", range: BOW_LIFT } },
        ],
      });
    const effector: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: bow,
      site: "hairFrog",
    };
    const elbow: IAutoMovieMotionHumanReach.IElbow = { type: "forearmLevel" };
    const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
      context,
      { phases },
    );
    const approach: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
      context,
      {
        phases,
        side: "right",
        elbow,
        recourse: [],
        stages: [
          {
            type: "goal",
            start: "ready",
            touch: true,
            goal: {
              effector,
              target: ready,
              align: "contact",
              freedom: { type: "fixed" },
            },
          },
          {
            type: "goal",
            start: "contact",
            touch: true,
            goal: {
              effector,
              target: contact,
              align: "contact",
              freedom: { type: "fixed" },
            },
          },
        ],
      },
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        approach,
        AutoMovieMotionHumanTrace.along(
          AutoMovieMotionHumanAuthoring.over(context, [base, approach]),
          {
            phases,
            start: "contact",
            end: "end",
            effector,
            frame,
            path,
            ratios: [0, phases.linear("contact", "end")(phases.time("lift")), 1],
            elbow,
          },
        ),
        AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: bow,
          sides: ["right"],
          start: "start",
          end: "end",
        }),
      ],
      family: "bowViolin",
      decisive: "contact",
      overlay: true,
    });
  }
}

/** Rudolf's beat order with provisional distances from the figure's centre. */
const FIGURES: Readonly<
  Record<
    IAutoMovieMotionHumanConduct.Meter,
    AutoMovieMotionHumanInstrumentStroke.IBeatFigure["ictuses"]
  >
> = {
  "2/4": [
    { inward: 0, up: -1 },
    { inward: -0.2, up: -0.4 },
  ],
  "3/4": [
    { inward: 0, up: -1 },
    { inward: -1, up: -0.6 },
    { inward: -0.3, up: -0.2 },
  ],
  "4/4": [
    { inward: 0, up: -1 },
    { inward: 1, up: -0.6 },
    { inward: -1, up: -0.6 },
    { inward: -0.3, up: -0.2 },
  ],
};

/** Named instants of the bow's approach, sound and lift. */
type BowInstant = "start" | "approach" | "ready" | "contact" | "lift" | "end";

/** Provisional local tilt in degrees for each outer string. */
const BOW_TILT: Readonly<
  Record<IAutoMovieMotionHumanBowViolinParams["string"], number>
> = {
  string1: -12,
  string4: 12,
};

/** Provisional frog-to-tip shares swept in each stroke direction. */
const BOW_TRAVEL: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanBowViolinParams["direction"]>,
    AutoMovieMotionHumanInstrumentStroke.IBowHair["travel"]
  >
> = {
  down: [0.18, 0.42],
  up: [0.42, 0.18],
};

/** Provisional proficiency range for lifting the bow clear. */
const BOW_LIFT: IAutoMovieMotionHumanVariation.IRange = {
  key: "bowViolin.lift",
  novice: 0.4,
  elite: 0.3,
  unit: "s",
  axis: "speed",
  source: {
    type: "provisional",
    missing: "the time to lift the bow clear after a stroke by violin proficiency",
  },
};
