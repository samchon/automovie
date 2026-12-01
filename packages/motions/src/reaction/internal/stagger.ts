import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStagger,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A stagger (`IAutoMovieMotionHumanStagger`): a blow pushes the centre of mass
 * past the base of support and capture steps catch it
 * (`AutoMovieMotionHumanStep.capture`, Hof, Gazendam and Sinke 2005; the
 * capture point, Pratt et al. 2006).
 *
 * The push leaves the body's centre at `speed` along the horizontal line from
 * where its source stands at the start to the entry root, the causal read a
 * reaction makes; with no source it comes from ahead. Its impulse is the body's
 * mass times that speed. The act gives the steps `STEPS` step periods from the
 * blow and then the righting beat: `tipped` half a period after the blow,
 * `caught` once the steps have had their time, `stroke` and `relax` there.
 * A push beyond what the steps catch is a fall, which `Step.capture` refuses
 * with the impulse they do catch.
 */
export const stagger: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStagger.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "stagger",
    physical: true,
    // A stagger flows into a guard or a knockdown.
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "guard", window: "fromStroke", blend: "smooth" },
        { target: "knockdown", window: "anytime", blend: "quick" },
      ],
    }),
    // A reaction interrupts whatever the body was doing, at any instant.
    accepts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "reflex" }],
    }),
    plan: planStagger,
  });

/*
 * The capture steps the act leaves room for, in step periods (the steps a
 * stagger recovers in before it is a fall).
 */
const STEPS: number = 4;

/*
 * The righting after the catch, seconds: the beat pause scaled by 1.125, the
 * settling the recovery holds before the guard.
 */
const RIGHTING: number = 0.45;

type StaggerInstant =
  | "start"
  | "push"
  | "tipped"
  | "caught"
  | "stroke"
  | "relax"
  | "end";

function planStagger(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanStagger.IParams = context.params;
  if (!(p.speed > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "speed",
      value: p.speed,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m/s", open: "minimum" },
      reason: `a stagger's push of ${p.speed} m/s moves nothing`,
      fix: "give a positive push speed",
    });
  const period: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.period",
  }).value;
  // Each phase opens at its named instant and runs to the next.
  const phases: IAutoMovieMotionHumanPhases<StaggerInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "push", length: 0.5 * period, fixed: true, event: false },
        { name: "tipped", length: (STEPS - 0.5) * period, fixed: true },
        { name: "caught", length: 0 },
        { name: "stroke", length: 0 },
        { name: "relax", length: RIGHTING },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "caught",
    parts: [
      AutoMovieMotionHumanStep.capture(context, {
        phases,
        impulse: AutoMovieEngineVector3.scale(
          push(context),
          context.body.massModel.mass * p.speed,
        ),
        at: "start",
      }),
    ],
  };
}

/*
 * The push's direction: horizontal, from where its source stands at the
 * start to the entry root; from ahead when none is named.
 */
function push(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
): IAutoMovieVector3 {
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const source: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target:
      context.params.target === undefined
        ? {
            type: "offset",
            of: { type: "root" },
            transform: {
              position: { x: 0, y: 0, z: 1 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          }
        : AutoMovieMotionHumanFrame.of(context, { target: context.params.target }),
    seconds: 0,
  }).position;
  return AutoMovieEngineVector3.normalize({
    x: root.x - source.x,
    y: 0,
    z: root.z - source.z,
  });
}
