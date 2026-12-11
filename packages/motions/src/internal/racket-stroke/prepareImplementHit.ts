import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanSport } from "../../sport/AutoMovieMotionHumanSport";
import { UP } from "../reference-frames/UP";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Drive a held face through checked ball contact with both sporting grips. */
export function prepareImplementHit(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.ImplementHit>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: AutoMovieMotionHumanSport.ImplementHit = context.params;
  AutoMovieMotionHumanEntry.planted(context);
  const ready: number = HumanMotionBound.above("ready", p.ready, 0, "s");
  const swing: number = HumanMotionBound.above("swing", p.swing, 0, "s");
  const recovery: number = HumanMotionBound.above("recovery", p.recovery, 0, "s");
  HumanMotionBound.above("velocity", AutoMovieEngineVector3.length(p.velocity), 0, "m/s");
  if (p.kind === "golfPutt" && p.velocity.y !== 0)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "velocity.y",
      value: p.velocity.y,
      reason: "a level putt gives the ball no upward or downward launch",
      fix: "give the level putt a horizontal velocity",
    });
  const lead: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
    prop: p.tool,
    ...(p.hand === undefined ? {} : { side: p.hand }),
    axis: "tool",
  });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "address", length: ready, fixed: true },
      { name: "ready", length: swing, fixed: true },
      { name: "impact", length: recovery, fixed: true },
    ],
    names: { end: "relax" },
  });
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases });
  const parts: IAutoMovieMotionHumanPreparedPart[] = [];
  const footing: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base]);
  if (p.lean !== undefined)
    parts.push(AutoMovieMotionHumanTrunk.lean(footing, {
      phases,
      start: "start",
      end: "end",
      rise: ready,
      fall: recovery,
      toward: { type: "heading", azimuth: 0 },
      angle: p.lean,
      share: "hips",
    }));
  if (p.kind !== "golfPutt") {
    const finish: number = HumanMotionBound.within(
      "turn.finishAfter", p.turn.finishAfter, 0, recovery, "s", "both",
    );
    const turned: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(footing, parts);
    parts.push(
      AutoMovieMotionHumanTrunk.turn(turned, {
        phases,
        start: "start",
        end: "impact",
        rise: ready,
        fall: swing,
        by: { type: "yaw", degrees: p.turn.backswing },
      }),
      AutoMovieMotionHumanTrunk.turn(turned, {
        phases,
        start: "impact",
        end: "end",
        rise: finish,
        fall: recovery - finish,
        by: { type: "yaw", degrees: p.turn.finish },
      }),
    );
  }
  const effector = {
    type: "held",
    prop: p.tool,
    site: p.kind === "baseballHit" ? "strike" : "face",
  } as const;
  const poised: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(footing, parts);
  const strike: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.strike(poised, {
    phases,
    side: lead,
    limb: `${lead}Arm`,
    goal: { effector, target: p.target, align: "frame" },
    through: UP,
    drive: { type: "speed", speed: p.speed },
    follow: p.follow,
    ...(p.kind === "golfPutt" ? {} : { windup: p.windup }),
    start: "start",
    time: "impact",
    end: "end",
  });
  const carrying: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(poised, [strike]);
  const second: ReturnType<typeof AutoMovieMotionHumanGrip.on> = AutoMovieMotionHumanGrip.on(carrying, {
    phases,
    side: lead === "left" ? "right" : "left",
    target: { type: "site", entity: p.tool, site: p.support.site },
    freedom: p.support.freedom,
    time: "ready",
    take: false,
  });
  if (!second.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [...parts, second],
      family: p.kind,
    });
  const held: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.carry(context, {
    phases,
    prop: p.tool,
    sides: [lead],
    start: "start",
    end: "end",
  });
  const ball: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.strike(
    AutoMovieMotionHumanAuthoring.over(carrying, [second.value]),
    {
      phases,
      prop: p.ball,
      effector,
      hand: lead,
      time: "impact",
      aim: { type: "velocity", velocity: p.velocity },
      contact: "sphere",
    },
  );
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts: [...parts, strike, second, held, ball],
    family: p.kind,
    decisive: "impact",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
    }),
  });
}
