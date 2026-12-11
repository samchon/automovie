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
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanSport } from "../../sport/AutoMovieMotionHumanSport";
import { UP } from "../reference-frames/UP";
import { admitHumanEntryHeld } from "../action-entry/requireHumanEntryHeld";
import { admitHumanEntryPlanted } from "../action-entry/requireHumanEntryPlanted";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Drive a held face through checked ball contact with both sporting grips. */
export function prepareImplementHit(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.ImplementHit>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: AutoMovieMotionHumanSport.ImplementHit = context.params;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(context);
  if (!planted.success) return planted;
  const { ready, swing, recovery }: AutoMovieMotionHumanSport.ImplementHit = p;
  for (const [axis, value, unit] of [
    ["ready", ready, "s"],
    ["swing", swing, "s"],
    ["recovery", recovery, "s"],
    ["velocity", AutoMovieEngineVector3.length(p.velocity), "m/s"],
  ] as const) {
    const admit: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(axis, value, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit,
    });
    if (!admit.success) return admit;
  }
  if (p.kind === "golfPutt" && p.velocity.y !== 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "velocity.y",
      value: p.velocity.y,
      reason: "a level putt gives the ball no upward or downward launch",
      fix: "give the level putt a horizontal velocity",
    }, context.entry.time);
  const heldAtEntry: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(context, {
    prop: p.tool,
    ...(p.hand === undefined ? {} : { side: p.hand }),
    axis: "tool",
  });
  if (!heldAtEntry.success) return heldAtEntry;
  const lead: AutoMovieHumanSide = heldAtEntry.value;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"address" | "ready" | "impact", "relax">> = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "address", length: ready, fixed: true },
      { name: "ready", length: swing, fixed: true },
      { name: "impact", length: recovery, fixed: true },
    ],
    names: { end: "relax" },
  });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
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
    const timing: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("turn.finishAfter", p.turn.finishAfter, {
      kind: "range", minimum: 0, maximum: recovery, open: "both", unit: "s",
    });
    if (!timing.success) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [...parts, timing], family: p.kind,
    });
    const finish: number = timing.value;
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
  const strike: ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPreparedPart>> = readHumanValidation(poised, () => AutoMovieMotionHumanReach.strike(poised, {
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
  }), phases.time("impact"));
  if (!strike.success) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases, base, parts: [...parts, strike], family: p.kind,
  });
  const carrying: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(poised, [strike.value]);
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
  const held: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry> = AutoMovieMotionHumanCustody.prepareCarry(context, {
    phases,
    prop: p.tool,
    sides: [lead],
    start: "start",
    end: "end",
  });
  if (!held.success) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases, base, parts: [...parts, strike, second, held], family: p.kind,
  });
  const ball: ReturnType<typeof AutoMovieMotionHumanCustody.strike> = AutoMovieMotionHumanCustody.strike(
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
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts: [...parts, strike, second, held, ball],
    family: p.kind,
    decisive: "impact",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "stand", window: "fromRelax", blend: "deliberate" }],
    }),
  });
  return clock.warnings === undefined ? prepared : {
    ...prepared,
    warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
  };
}
