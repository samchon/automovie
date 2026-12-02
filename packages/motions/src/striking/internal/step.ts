import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Fighting-stance footwork: steps that keep the stance, the foot on the side
 * of travel moving first and the other following to restore the stance
 * without crossing (IBA coaching manual pp. 36 to 39: forward, the lead foot
 * then the rear; back, the rear then the lead; sideways, the near foot then
 * the far), the gloves held at the guard (`AutoMovieMotionHumanGuard.hold`).
 *
 * Each step takes `step.period` (about three steps a second, inside the 2 to
 * 3.5 of ring footwork): the first foot in its first half, the other in its
 * second, once the first has landed (`AutoMovieMotionHumanStep.shuffle`). A
 * straight step travels `step.stanceShare` of the stance the performer stands
 * in, along its line from the rear foot to the lead. A turn without travel
 * pivots on the lead foot's ball; a changed lead lands the last step mirrored.
 * An interrupted step's airborne foot lands first.
 */
export const step: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStep.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "step",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "step", window: "anytime", blend: 0.1 },
        { target: "guard", window: "anytime", blend: 0.15 },
        { target: "punch", window: "anytime", blend: 0.1 },
        { target: "kick", window: "anytime", blend: 0.1 },
        { target: "defend", window: "anytime", blend: 0.1 },
      ],
    }),
    plan: planStep,
  });

function planStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanStep.IParams = context.params;
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole("steps", p.steps ?? 1);
  const turn: number = p.turn ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within("turn", turn, -90 * count, 90 * count, "deg");
  // The stance the performer stands in: its lead, its line from the rear ankle
  // to the lead's, and its length along that line.
  const stood: IAutoMovieMotionHumanGuard.IStance = AutoMovieMotionHumanGuard.stance(context);
  const lead: AutoMovieHumanSide = stood.lead;
  const stance: number = stood.length;
  const forward: IAutoMovieVector3 = stood.line;
  const left: IAutoMovieVector3 = AutoMovieEngineVector3.cross({ x: 0, y: 1, z: 0 }, forward);
  const swap: boolean = p.lead !== undefined && p.lead !== lead;
  const transition: boolean = turn !== 0 || swap;
  const share: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "step.stanceShare" },
  );
  const length: number = p.length ?? (transition ? 0 : share.value * stance);
  AutoMovieMotionHumanRefusal.Bound.within("length", length, 0, stance, "m", transition ? undefined : "minimum");
  const period: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "step.period" },
  );
  const phases: IAutoMovieMotionHumanPhases<"lift" | "follow" | "rest" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: period.value / 2, event: false },
        { name: "follow", length: period.value / 2, event: false },
        ...(count === 1
          ? []
          : [{ name: "rest" as const, length: (count - 1) * period.value, event: false }]),
      ],
    });
  const unit: IAutoMovieVector3 =
    p.direction === "forward"
      ? forward
      : p.direction === "back"
        ? AutoMovieEngineVector3.scale(forward, -1)
        : p.direction === "left"
          ? left
          : AutoMovieEngineVector3.scale(left, -1);
  const pivot: AutoMovieHumanSide | undefined =
    length === 0 && turn !== 0 && !swap ? lead : undefined;
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanStep.shuffle(context, {
        phases,
        travel: AutoMovieEngineVector3.scale(unit, length),
        start: "lift",
        end: "follow",
        follow: { type: "step", start: "follow", end: count === 1 ? "end" : "rest" },
        count,
        turn: turn / count,
        ...(pivot === undefined ? {} : { pivot }),
        ...(p.lead === undefined ? {} : { lead: p.lead }),
      }),
      AutoMovieMotionHumanGuard.hold(context, {
        phases,
        start: "start",
        end: "end",
        lead,
        ...(p.guard === undefined ? {} : { style: p.guard }),
      }),
      AutoMovieMotionHumanAuthoring.part({ defaults: [share.use, period.use] }),
    ],
  };
}
