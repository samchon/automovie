import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanGuard } from "../../authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { HumanBound } from "../../law/internal/HumanBound";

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
    interrupts: {
      step: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: 0.1 }],
      guard: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: 0.15 }],
      punch: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: 0.1 }],
      kick: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: 0.1 }],
      defend: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: 0.1 }],
    },
    plan: planStep,
  });

function planStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const p: IAutoMovieMotionHumanStep.IParams = context.params;
  const count: number = HumanBound.whole("steps", p.steps ?? 1);
  const turn: number = p.turn ?? 0;
  HumanBound.within("turn", turn, -90 * count, 90 * count, "deg");
  const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] = context.entry.feet;
  // The stance the performer stands in: its line from the rear ankle to the
  // lead's, and its length along that line.
  const r: number = (context.entry.posture.yaw * Math.PI) / 180;
  const heading: IAutoMovieVector3 = { x: Math.sin(r), y: 0, z: Math.cos(r) };
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    feet.right.ankle,
    feet.left.ankle,
  );
  const lead: AutoMovieHumanSide =
    AutoMovieEngineVector3.dot(apart, heading) > 0 ? "right" : "left";
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    { x: apart.x, y: 0, z: apart.z },
    lead === "right" ? 1 : -1,
  );
  const stance: number = AutoMovieEngineVector3.length(span);
  const forward: IAutoMovieVector3 =
    stance > 0 ? AutoMovieEngineVector3.scale(span, 1 / stance) : heading;
  const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  const swap: boolean = p.lead !== undefined && p.lead !== lead;
  const transition: boolean = turn !== 0 || swap;
  const share: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "step.stanceShare" },
  );
  const length: number = p.length ?? (transition ? 0 : share.value * stance);
  HumanBound.within("length", length, 0, stance, "m", transition ? undefined : "minimum");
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
        from: "lift",
        to: "follow",
        follow: { type: "step", from: "follow", to: count === 1 ? "end" : "rest" },
        count,
        turn: turn / count,
        ...(pivot === undefined ? {} : { pivot }),
        ...(p.lead === undefined ? {} : { lead: p.lead }),
      }),
      AutoMovieMotionHumanGuard.hold(context, {
        phases,
        from: "start",
        to: "end",
        lead,
        ...(p.guard === undefined ? {} : { style: p.guard }),
      }),
      AutoMovieMotionHumanAuthoring.part({ defaults: [share.use, period.use] }),
    ],
  };
}
