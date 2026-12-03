import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrace } from "../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../perform/AutoMovieMotionHumanObject";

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
   */
  export function conduct(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { baton, meter, lock }: IAutoMovieMotionHumanConduct.IParams =
      context.params;
    const hand: AutoMovieHumanSide | undefined = context.params.hand;
    const side: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
      prop: baton,
      axis: "baton",
      ...(hand === undefined ? {} : { side: hand }),
    });
    AutoMovieMotionHumanRefusal.Bound.within(
      "baton holders",
      AutoMovieMotionHumanEntry.holding(context, baton).length,
      1,
      1,
      "hands",
    );
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanObject.check(context, { prop: baton, sites: ["tip"] }),
      "baton",
    );
    const figure: readonly IConductIctus[] = FIGURES[meter];
    const bars: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "bars",
      context.params.bars ?? 2,
    );
    const bpm: number = context.params.bpm ?? 120;
    const { beats, spans }: IAutoMovieMotionHumanPhasesBeats =
      AutoMovieMotionHumanPhases.beats(context, {
        source:
          lock === undefined
            ? { type: "tempo", bpm, offset: 60 / bpm }
            : {
                type: "cues",
                entity: lock.of,
                mode: lock.mode ?? "regularized",
                ...(lock.event === undefined ? {} : { event: lock.event }),
              },
        count: bars * figure.length,
        meter: figure.length,
      });
    const first: number = AutoMovieMotionHumanRefusal.Bound.above(
      "first beat",
      beats[0]!,
      0,
      "s",
    );
    const period: number = spans.at(-1)!;
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "prepare", length: first, event: false, fixed: true },
          ...beats.map(
            (_: number, i: number): IAutoMovieMotionHumanPhases.IPhase => ({
              name: `beat.${i + 1}`,
              length: spans[i] ?? period,
              fixed: true,
            }),
          ),
        ],
        names: {
          "beat.1": "strokeStart",
          [`beat.${beats.length}`]: "strokeEnd",
        },
      });
    const frame: IAutoMovieMotionFrameTargetRoot = { type: "root" };
    const tip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareRelative(
      context,
      {
        target: { type: "site", entity: baton, site: "tip" },
        in: frame,
      },
    )(0).position;
    const { shoulderHalfWidth, shoulderHeight, forearm, upperArm } =
      context.body.measure;
    const inward: number = side === "right" ? 1 : -1;
    const center: IAutoMovieVector3 = {
      x: -inward * shoulderHalfWidth / 2,
      y: shoulderHeight - 0.1,
      z: forearm + 0.6 * upperArm,
    };
    const ictuses: readonly IAutoMovieVector3[] = beats.map(
      (_: number, i: number): IAutoMovieVector3 => {
        const key: IConductIctus = figure[i % figure.length]!;
        return AutoMovieEngineVector3.add(center, {
          x: inward * key.inward * FIGURE_HALF,
          y: key.up * FIGURE_HALF,
          z: 0,
        });
      },
    );
    const keys: readonly IConductKey[] = [
      { time: 0, point: tip },
      {
        time: first / 4,
        point: AutoMovieEngineVector3.add(center, {
          x: 0,
          y: FIGURE_HALF,
          z: 0,
        }),
      },
      ...ictuses.flatMap(
        (point: IAutoMovieVector3, i: number): IConductKey[] => {
          const time: number = beats[i]!;
          const next: IAutoMovieVector3 | undefined = ictuses[i + 1];
          return next === undefined
            ? [{ time, point }]
            : [
                { time, point },
                {
                  time: AutoMovieEngineMath.midpoint(time, beats[i + 1]!),
                  point: AutoMovieEngineVector3.add(
                    AutoMovieEngineVector3.prepareLerp(point, next)(0.5),
                    REBOUND,
                  ),
                },
              ];
        },
      ),
      { time: phases.end, point: tip },
    ];
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          start: "start",
          end: "end",
          effector: { type: "held", prop: baton, site: "tip" },
          path: { type: "polyline", points: keys.map(({ point }) => point) },
          frame,
          ratios: keys.map(({ time }) => time / phases.end),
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
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanObject.check(context, {
        prop: bow,
        sites: ["hairFrog", "hairTip"],
      }),
      "bow",
    );
    const bar: IAutoMovieAffordance = AutoMovieMotionHumanObject.site(context, {
      prop: violin,
      site: string,
      kinds: ["bar"],
      axis: "string",
    });
    const length: number = AutoMovieMotionHumanRefusal.Bound.above(
      "string.length",
      bar.length ?? 0,
      0,
      "m",
    );
    const frame: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: violin,
      site: string,
    };
    const frog: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: bow,
      site: "hairFrog",
    };
    const hair: number = AutoMovieMotionHumanRefusal.Bound.above(
      "bow.hairLength",
      AutoMovieMotionHumanFrame.prepareDistance(context, {
        from: frog,
        to: { type: "site", entity: bow, site: "hairTip" },
      })(0),
      0,
      "m",
    );
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
      { x: 1, y: 0, z: 0 },
    )(string === "string1" ? -12 : 12);
    const hairAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      { x: 0, y: 0, z: 1 },
    );
    const sounding: IAutoMovieVector3 = { x: -0.4 * length, y: 0, z: 0 };
    const [from, to]: readonly [number, number] =
      direction === "up" ? [0.42, 0.18] : [0.18, 0.42];
    const opening: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      sounding,
      hairAxis,
      -from * hair,
    );
    const finish: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      sounding,
      hairAxis,
      -to * hair,
    );
    const ready: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> =
      {
        type: "offset",
        of: frame,
        transform: {
          position: AutoMovieEngineVector3.add(opening, BOW_CLEARANCE),
          rotation: turn,
        },
      };
    const phases: IAutoMovieMotionHumanPhases<BowInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "approach",
            length: {
              type: "aimed",
              reach: AutoMovieMotionHumanFrame.prepareDistance(context, {
                from: frog,
                to: ready,
              })(0),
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
              target: {
                type: "offset",
                of: frame,
                transform: { position: opening, rotation: turn },
              },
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
            path: {
              type: "polyline",
              points: [
                opening,
                finish,
                AutoMovieEngineVector3.add(finish, BOW_CLEARANCE),
              ],
            },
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

/** A bar's tip key, in shares of the figure's half width and half height. */
interface IConductIctus {
  inward: number;
  up: number;
}

/** A tip key in the performer's root frame at an action second. */
interface IConductKey {
  time: number;
  point: IAutoMovieVector3;
}

/** Rudolf's beat order with provisional distances from the figure's centre. */
const FIGURES: Readonly<
  Record<IAutoMovieMotionHumanConduct.Meter, readonly IConductIctus[]>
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

/** A forearm-sized figure half width and height, metres. */
const FIGURE_HALF: number = 0.18;

/** The rebound above the chord between ictuses, metres. */
const REBOUND: IAutoMovieVector3 = { x: 0, y: 0.6 * FIGURE_HALF, z: 0 };

/** Named instants of the bow's approach, sound and lift. */
type BowInstant = "start" | "approach" | "ready" | "contact" | "lift" | "end";

/** Provisional clearance along the string's outward axis, metres. */
const BOW_CLEARANCE: IAutoMovieVector3 = { x: 0, y: 0.035, z: 0 };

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
