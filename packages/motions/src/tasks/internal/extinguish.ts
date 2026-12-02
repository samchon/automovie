import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export const extinguish: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFirefight.IExtinguish> =
  AutoMovieMotionHumanAuthoring.law({
    name: "extinguish",
    interrupts: {
      any: [
        {
          window: { start: "strokeEnd", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    plan,
  });

// Staging times pending measured approach, squeeze and sweep timing.
const APPROACH: number = 0.35;
const LEVER: number = 0.15;
const SWEEP: number = 1.2;

function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IExtinguish>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const { prop, target, sweeps } = context.params;
  const count: number = Math.round(sweeps ?? 3);
  const span: number = context.params.span ?? 40;
  if (count < 1 || !(span > 0 && span < 180))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "sweeps",
      value: { sweeps: count, span },
      feasible: null,
      reason:
        "sweeps are a positive whole count with a span between 0 and 180 degrees",
      fix: "give one or more whole sweeps and a span under a half turn",
    });
  const side: AutoMovieHumanSide =
    context.entry.holds.left === prop ? "left" : "right";
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: APPROACH, event: false },
        { name: "squeeze", length: LEVER, event: false },
        { name: "strokeStart", length: SWEEP * count },
        { name: "strokeEnd", length: LEVER },
        { name: "released", length: APPROACH, event: false },
      ],
    });
  const carry: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanCustody.carry(context, {
      phases,
      prop,
      sides: [side],
      start: "start",
      end: "end",
    });
  admit(context, prop);
  const center: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: AutoMovieMotionHumanFrame.at(context, {
      target: AutoMovieMotionHumanFrame.of(context, { target }),
      seconds: 0,
    }),
  };
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        stages: [
          {
            type: "stroke",
            stroke: {
              type: "aim",
              mode: "centered",
              effector: { type: "held", prop, site: "nozzle" },
              axis: { x: 0, y: 1, z: 0 },
              target: center,
              span,
              vary: context.params.span === undefined,
            },
            count,
            start: "strokeStart",
            end: "strokeEnd",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanHand.driveHeld(context, {
        phases,
        prop,
        side,
        by: { digit: "index", site: "leverTip" },
        start: "squeeze",
        time: "strokeStart",
        holdEnd: "strokeEnd",
        end: "released",
      }),
      carry,
    ],
    decisive: "strokeStart",
  };
}

function admit(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): void {
  const read: IAutoMovieMotionHumanPropReader = context.prop(prop);
  function site(id: string): IAutoMovieAffordance {
    const found: IAutoMovieAffordance | undefined = read.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: prop,
        feasible: null,
        reason: prop + " declares no " + id,
        fix: "hold an extinguisher with a pin, lever, lever tip and nozzle",
      });
    return found;
  }
  const pin: IAutoMovieAffordance = site("pin");
  site("lever");
  site("nozzle");
  const travel: number = pin.travel ?? 0;
  const pulled: number = read.state?.(context.offset)?.["pin"] ?? 0;
  if (pulled < travel - 1e-6)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "prop",
      value: pulled,
      feasible: { kind: "range", minimum: travel, maximum: travel, unit: "m" },
      reason: "the lever is locked while the pin is in",
      fix: "pull the pin first (the chain's pass)",
    });
}
