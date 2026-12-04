import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { sweepEnds } from "./sweepEnds";

/*
 * One member of a two-member hose team holding a charged line against its
 * nozzle reaction (IFSTA, Essentials of Fire Fighting, hose handling).
 *
 * The nozzle operator holds the line by its nozzle (taken up before). The free
 * hand swings the nozzle's `bail` open as the stream starts and keeps it on the
 * open bail through the sweeps (`AutoMovieMotionHumanGrip.drive`, a swing of
 * the bail on its hinge); the shut-off is the next action's. The
 * holding arm points the stream's `tip` (its +Y the stream) onto the target and
 * sweeps it side to side, `SPAN` degrees about the vertical through the
 * performer, `sweeps` times (`AutoMovieMotionHumanReach.arm`, an aim stroke);
 * the line stays in that hand (`AutoMovieMotionHumanCustody.carry`).
 *
 * The backup member, behind, grips the line at their `grip` with both hands
 * without carrying it, each a power grip sharing the grip's length, the hands
 * following the grip where the operator's hold puts the line
 * (`AutoMovieMotionHumanGrip.on`, released as the stream shuts).
 *
 * Both members lean into the reaction: the stream pushes the line back with
 * `REACTION` newtons, which the team shares, so each member's trunk tips
 * toward the line's work by `atan(REACTION / 2 / (m g))`, the lean that brings
 * the body's weight to balance its share (`AutoMovieMotionHumanTrunk.lean`).
 * `advance` is walked by the team before (`hoseTeam`); here the members stand.
 * Events: `strokeStart` as the stream opens, `strokeEnd` as it shuts.
 *
 * Refusals: `parameter` on `target` for an operator without one; `parameter`
 * on `sweeps` for a count that is not a positive whole number; the owners'
 * refusals of a line not held, a missing site and a grip beyond the arm.
 */
export function hoseLine(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IHoseLine>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...planHoseLine(context),
    interrupts: {
      any: [
        {
          window: { start: "strokeEnd", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
  });
}

/*
 * The nozzle reaction of a 150 gpm fog stream at 100 psi, newtons: the IFSTA
 * fog-nozzle formula NR = 0.0505 Q sqrt(P) gives 75.75 lbf, 337 N. The flow
 * and pressure are a common hand line's.
 */
const REACTION: number = 0.0505 * 150 * Math.sqrt(100) * 4.448;

/*
 * Gravity, metres per second squared.
 */
const G: number = 9.81;

/*
 * Half the time to set the hands and the lean, and half the shut-down,
 * seconds.
 */
const SET: IAutoMovieMotionHumanVariation.IRange = {
  key: "hoseLine.set",
  novice: 0.3,
  elite: 0.3,
  unit: "s",
  axis: "timing",
  source: {
    type: "provisional",
    missing: "a measured time for a nozzle operator to open or close a bail",
  },
};

/*
 * One full sweep of the stream, side to side and back, seconds.
 */
const SWEEP: IAutoMovieMotionHumanVariation.IRange = {
  key: "hoseLine.sweep",
  novice: 1.2,
  elite: 1.2,
  unit: "s",
  axis: "timing",
  source: {
    type: "provisional",
    missing: "a measured sweep period of a hand line",
  },
};

/*
 * Sweeps when none are asked.
 */
const SWEEPS: number = 3;

/*
 * The sweep's full angle, degrees.
 */
const SPAN: IAutoMovieMotionHumanVariation.IRange = {
  key: "hoseLine.span",
  novice: 30,
  elite: 30,
  unit: "degrees",
  source: {
    type: "provisional",
    missing: "a measured sweep width of a hand line over a fire's base",
  },
};

function planHoseLine(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IHoseLine>,
): Parameters<typeof AutoMovieMotionHumanAuthoring.prepare>[1] {
  const p: IAutoMovieMotionHumanFirefight.IHoseLine = context.params;
  const sweeps: number = p.sweeps ?? SWEEPS;
  if (!(Number.isInteger(sweeps) && sweeps > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "sweeps",
      value: sweeps,
      reason: "the stream sweeps a positive whole number of times",
      fix: "give a whole count of sweeps, at least 1",
    });
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "set", length: { type: "range", range: SET }, event: false },
        { name: "open", length: { type: "range", range: SET }, event: false },
        ...Array.from(
          { length: sweeps },
          (_: unknown, k: number): IAutoMovieMotionHumanPhases.IPhase => ({
            name: k === 0 ? "strokeStart" : `sweep${k + 1}`,
            length: { type: "range", range: SWEEP },
            event: k === 0,
          }),
        ),
        { name: "strokeEnd", length: { type: "range", range: SET } },
        { name: "shut", length: { type: "range", range: SET }, event: false },
      ],
    });
  const lean: number =
    (Math.atan(REACTION / 2 / (context.body.profile.mass * G)) * 180) / Math.PI;
  const work: IAutoMovieMotionFrameTarget =
    p.target === undefined
      ? { type: "site", entity: p.prop, site: p.grip }
      : AutoMovieMotionHumanFrame.of(context, { target: p.target });
  const leaning: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.lean(context, {
      phases,
      toward: { type: "target", target: work },
      angle: lean,
      start: "start",
      end: "end",
      // The lean comes in as the hands set and goes as the line shuts.
      rise: phases.time("strokeStart"),
      fall: phases.end - phases.time("strokeEnd"),
    });
  const leaned: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IHoseLine> =
    { ...AutoMovieMotionHumanAuthoring.over(context, [leaning]), params: p };
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      leaning,
      ...(p.role === "nozzle"
        ? nozzle(leaned, phases, sweeps)
        : backup(leaned, phases)),
    ],
    decisive: "strokeStart",
  };
}

/*
 * The operator: the bail opened by the free hand, the stream swept by the
 * holding arm.
 */
function nozzle(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IHoseLine>,
  phases: IAutoMovieMotionHumanPhases<string>,
  sweeps: number,
): IAutoMovieMotionHumanPreparedPart[] {
  const p: IAutoMovieMotionHumanFirefight.IHoseLine = context.params;
  if (p.target === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target",
      value: "absent",
      reason: "the nozzle operator aims the stream at a target",
      fix: "give the target the stream sweeps",
    });
  const side: AutoMovieHumanSide =
    context.entry.holds.left === p.prop ? "left" : "right";
  const free: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const span: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SPAN });
  return [
    prepareHumanPart({ variations: [span.use] }),
    AutoMovieMotionHumanReach.arm(context, {
      phases,
      side,
      stages: [
        {
          type: "stroke",
          stroke: {
            type: "aim",
            effector: { type: "held", prop: p.prop, site: "tip" },
            axis: { x: 0, y: 1, z: 0 },
            between: sweepEnds(context, p.target, span.value),
          },
          count: sweeps,
          start: "strokeStart",
          end: "strokeEnd",
        },
      ],
      back: "end",
    }),
    AutoMovieMotionHumanCustody.carry(context, {
      phases,
      prop: p.prop,
      sides: [side],
      start: "start",
      end: "end",
    }),
    // The free hand takes the bail's tip, which rides the bail's hinge, over
    // the set's first half and swings it open, the hinge's declared travel,
    // over the second, so the stream starts open.
    AutoMovieMotionHumanGrip.drive(context, {
      phases,
      target: { type: "site", entity: p.prop, site: "bailTip" },
      effector: { type: "hand", side: free, surface: "grip" },
      mechanism: { type: "swing", angle: bailTravel(context, p.prop) },
      time: "open",
      holdEnd: "strokeStart",
    }),
  ];
}

/*
 * The bail's declared opening, degrees; refuses `affordance` on `prop` for a
 * line whose nozzle declares no bail with a travel.
 */
function bailTravel(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): number {
  const travel: number | undefined = context
    .prop(prop)
    .prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === "bail",
    )?.travel;
  if (travel === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop,
      reason: `${prop} declares no nozzle bail with a travel`,
      fix: "hold a hose line whose nozzle declares `tip` and `bail`",
    });
  return travel;
}

/*
 * The backup: both hands on the line's grip, each on its half, without
 * carrying it.
 */
function backup(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IHoseLine>,
  phases: IAutoMovieMotionHumanPhases<string>,
): IAutoMovieMotionHumanPreparedPart[] {
  const p: IAutoMovieMotionHumanFirefight.IHoseLine = context.params;
  return [
    AutoMovieMotionHumanGrip.together(context, {
      phases,
      target: { type: "site", entity: p.prop, site: p.grip },
      grip: "power",
      left: 0.75,
      right: 0.25,
      time: "strokeStart",
      release: "strokeEnd",
      back: "end",
    }),
  ];
}
