import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanPerturb,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanForce } from "../../authoring/AutoMovieMotionHumanForce";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { collapse } from "./collapse";
import { knockdown } from "./knockdown";

/*
 * One perturbation law whose response follows from the forces on its performer
 * (`IAutoMovieMotionHumanPerturb`), as the author states it or the push decides
 * it:
 *
 * - `auto`, `absorb`, `step`: the impulses on the performer from one pendulum
 *   time constant before the start (`context.forces`) are caught by capture
 *   steps (`AutoMovieMotionHumanStep.capture`, Hof, Gazendam and Sinke 2005);
 *   a push the base absorbs moves nothing.
 * - `fall`: the way the push goes in the body's frame
 *   (`AutoMovieMotionHumanFrame.relative`): from behind a forward `collapse`,
 *   from a side a sideways `collapse` away from it, from ahead a `knockdown`.
 * - `resist`, `yield`: the answer to the sustained pull on the body
 *   (`AutoMovieMotionHumanForce.respond`), braced or drawn.
 * - `thrown`: the drawn body turned over the partner's fulcrum and thrown
 *   (`AutoMovieMotionHumanForce.pivot`).
 */
export const perturb: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPerturb.IParams> =
  {
    ...AutoMovieMotionHumanAuthoring.law({
      name: "perturb",
      physical: true,
      // A perturbation flows into a guard or a knockdown, as a stagger does.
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
      plan: planCaught,
    }),
    plan: planPerturb,
  };

/*
 * The capture steps the act leaves room for, in step periods, and the
 * righting after them, seconds (as `stagger`'s).
 */
const STEPS: number = 4;
const RIGHTING: number = 0.45;

type CaughtInstant = "start" | "push" | "caught" | "relax" | "end";
type ResponseInstant = "start" | "answer" | "throw" | "end";

function planPerturb(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const outcome: NonNullable<IAutoMovieMotionHumanPerturb.IParams["outcome"]> =
    context.params.outcome ?? "auto";
  if (outcome === "resist" || outcome === "yield" || outcome === "thrown")
    return AutoMovieMotionHumanAuthoring.act(context, answer(context, outcome));
  if (outcome === "fall") return fall(context);
  return AutoMovieMotionHumanAuthoring.act(context, planCaught(context));
}

/*
 * The push caught on the feet: the capture steps the impulse asks for.
 */
function planCaught(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const period: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.period",
  }).value;
  const phases: IAutoMovieMotionHumanPhases<CaughtInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "push", length: STEPS * period, fixed: true, event: false },
        { name: "caught", length: 0 },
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
        impulse: impulse(context),
        at: "start",
      }),
    ],
  };
}

/*
 * The answer to a sustained pull, braced (`resist`) or drawn (`yield`), and for
 * `thrown` the turn over the partner's fulcrum, its phases the pull's own
 * instants (`AutoMovieMotionHumanForce.response`).
 */
function answer(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
  outcome: "resist" | "yield" | "thrown",
): IAutoMovieMotionHumanAuthoring.IAct {
  const pivot: IAutoMovieMotionHumanForce.IFulcrum | undefined =
    outcome === "thrown" ? fulcrum(context) : undefined;
  const stated: IAutoMovieMotionHumanForce.Outcome =
    outcome === "resist" ? "resist" : "drawn";
  const read: IAutoMovieMotionHumanForce.IResponse =
    AutoMovieMotionHumanForce.response(context, {
      from: 0,
      outcome: stated,
      ...(pivot === undefined ? {} : { pivot }),
    });
  const phases: IAutoMovieMotionHumanPhases<ResponseInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "answer",
          length: outcome === "resist" ? Math.max(read.ends, read.braced) : read.broken,
          fixed: true,
        },
        ...(pivot === undefined || read.land === undefined
          ? []
          : [{ name: "throw" as const, length: read.land - read.broken, fixed: true }]),
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.stand(context, { phases }),
    parts: [
      AutoMovieMotionHumanForce.respond(context, {
        phases,
        from: "start",
        to: pivot === undefined ? "end" : "throw",
        outcome: stated,
      }),
      ...(pivot === undefined
        ? []
        : [AutoMovieMotionHumanForce.pivot(context, { phases, from: "start", ...pivot })]),
    ],
  };
}

/*
 * A fall the push sends the body into: the shipped `collapse` forward or
 * sideways, or the shipped `knockdown` for a push from ahead.
 */
function fall(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const push: IAutoMovieVector3 = impulse(context);
  const root: IAutoMovieVector3 = context.entry.posture.root;
  // Where the push points, read in the body's own frame.
  const local: IAutoMovieVector3 = AutoMovieMotionHumanFrame.relative(context, {
    target: {
      type: "world",
      transform: {
        position: AutoMovieEngineVector3.add(root, { x: push.x, y: 0, z: push.z }),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    in: { type: "root" },
    seconds: 0,
  }).position;
  if (local.z < -Math.abs(local.x))
    return knockdown.plan({ ...context, params: {} });
  return collapse.plan({
    ...context,
    params: {
      direction: local.z >= Math.abs(local.x) ? "forward" : "sideways",
      side: local.x >= 0 ? "left" : "right",
    },
  });
}

/*
 * The impulse on the performer: the sum of the impulses `context.forces` opens
 * within one pendulum time constant `1 / ω0` before the start, the span within
 * which the body has not yet moved by more than its own response.
 */
function impulse(context: IAutoMovieMotionHumanActionContext): IAutoMovieVector3 {
  const frequency: number = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
      context.body.measure.hipHeight,
    ),
  );
  return (context.forces?.(-1 / frequency, 0) ?? [])
    .filter(
      (f: IAutoMovieMotionHumanForce): f is IAutoMovieMotionHumanImpulse =>
        f.kind === "impulse",
    )
    .reduce(
      (sum: IAutoMovieVector3, f: IAutoMovieMotionHumanImpulse): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(sum, f.impulse),
      { x: 0, y: 0, z: 0 },
    );
}

/*
 * The thrower and its fulcrum a throw names; refused when either is absent.
 */
function fulcrum(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
): IAutoMovieMotionHumanForce.IFulcrum {
  const p: IAutoMovieMotionHumanPerturb.IParams = context.params;
  if (p.partner === undefined || p.fulcrum === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "fulcrum",
      value: p.fulcrum ?? null,
      reason:
        "a throw turns the body over the thrower's fulcrum, and no thrower and fulcrum region are named",
      fix: "name the thrower (partner) and the region of theirs the body turns over (fulcrum)",
    });
  return {
    by: p.partner,
    fulcrum: p.fulcrum,
    ...(p.on === undefined ? {} : { on: p.on }),
  };
}
