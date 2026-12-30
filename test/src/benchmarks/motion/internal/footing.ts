import type * as Compiler from "@automovie/compiler";
import type * as Human from "@automovie/human";
import type {
  IAutoMovieHumanInput,
  IAutoMovieStaging,
} from "@automovie/interface";
import type * as Motions from "@automovie/motions";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "./digest.ts";
import { measure } from "./measure.ts";
import { sessionCounts } from "./sessionCounts.ts";

interface ISource {
  readonly compiler: typeof Compiler;
  readonly human: typeof Human;
  readonly motions: typeof Motions;
}

/**
 * Measure the first compilation of the two full human inputs of the standing
 * and lowered sway cases. Counted runs describe calls only. Each entry names
 * its bundle and offset, since several owners have an `again` function.
 */
export const footing: IMotionWorkload<ISource> = {
  name: "footing",
  exact: true,
  inputs: [{ scene: ["stance", "dance"] }],
  cases: () => ["compile"],
  load: (read) => ({
    compiler: read<typeof Compiler>("@automovie/compiler"),
    human: read<typeof Human>("@automovie/human"),
    motions: read<typeof Motions>("@automovie/motions"),
  }),
  required: () => ["outputHash", "findingsHash", "timing"],
  async run(
    { compiler, human, motions },
    { input, observe, report, enter, workSinceLast },
  ) {
    const { scene } = input;
    assert(scene === "stance" || scene === "dance");
    const session = new compiler.AutoMovieCompiler(observe && { observe });
    try {
      const declaration: IAutoMovieHumanInput = {
        type: "human", id: "a",
        ...human.AutoMovieHumanParameters.fromRecord({ sex: "female", massKg: 62, measures: { stature: 1629.4 } }),
      };
      const rig = session.model.product(declaration, { type: "rig" });
      assert(rig.success);
      const heel = rig.value.ends?.find(({ id }) => id === "leftHeel");
      assert(heel);
      const staging = stand(motions, scene, -heel.rest.position.y);
      assert(session.staging.replace([declaration]).success);
      const inputHash = digest([declaration, staging]);
      workSinceLast?.();
      enter?.("compile");
      const { value: { value, timing }, calls } = await sessionCounts(
        observe !== undefined,
        () => measure(() => session.staging.compile({ staging })),
      );
      const work = workSinceLast?.();
      const findings = [...(value.success ? [] : value.errors), ...(value.warnings ?? [])];
      const result = {
        inputHash, outputHash: digest(value), findingsHash: digest(findings), findings, timing, calls,
        ...(work && { work }),
        ...(observe && { restarts: value.value === null ? null : restarts(calls) }),
      };
      report(value.value === null
        ? { case: "compile", ...result, outcome: "refused", errors: findings }
        : { case: "compile", ...result, outcome: "measured", success: value.success, duration: value.value.motion.interval.end });
    } finally {
      enter?.(null);
      session.close();
    }
  },
};

/** Both acts begin with the heels on the floor. The four beats go left, right, left and right. */
function stand(
  { AutoMovieMotionStance, AutoMovieMotionDance }: typeof Motions,
  scene: "stance" | "dance",
  height: number,
): IAutoMovieStaging {
  const from = { type: "instant", id: "start" } as const;
  const stood = { type: "instant", id: "first/end" } as const;
  return {
    type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, report: [],
    ...(scene === "stance" && { end: { type: "instant" as const, id: "close" } }),
    bodies: [{
      id: "a", rig: { type: "reference", target: "human", id: "a" },
      start: {
        in: { type: "world" }, values: [],
        place: { position: { x: 0, y: height, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }],
    statements: [
      { ...from, at: { type: "second", second: 0 } },
      ...(scene === "stance" ? [
        { type: "instant" as const, id: "close", at: { type: "second" as const, second: 2 } },
        AutoMovieMotionStance.still({ id: "first", from, body: "a", lasts: { ...from, offset: 0.8 }, balanced: false }),
        AutoMovieMotionStance.still({ id: "rest", from: stood, stood, body: "a", balanced: true, lasts: null }),
      ] : [
        AutoMovieMotionDance.sway({
          id: "dances", from, body: "a", opens: 0.6, seconds: 0.5, overlap: 0.2, passes: 1, ends: "far",
          closes: 0.4, aside: 0.04, trails: 0.2, sinks: 0.02,
        }),
      ]),
    ],
  };
}

/**
 * Every completed playLeg has one final playSteps and one more per change
 * of times or contacts. Each playSteps makes one playFrom and at most one
 * more to account for loose loads. Keep missing or ambiguous counters unknown.
 */
function restarts(calls: Readonly<Record<string, number>> | undefined) {
  if (!calls) return null;
  const count = (owner: string, name: string): number | null => {
    const matches = Object.entries(calls).filter(([key]) =>
      key.startsWith(owner + "/") && key.split("#")[1]?.split("@")[0]?.replace(/\d+$/u, "") === name);
    return matches.length === 1 ? matches[0]![1] : null;
  };
  const legs = count("compiler", "playLeg");
  const steps = count("kinematics", "playSteps");
  const passes = count("kinematics", "playFrom");
  if (legs === null || steps === null || passes === null || legs === 0 ||
      steps < legs || passes < steps || passes > 2 * steps) return null;
  return { timingOrContact: steps - legs, looseLoads: passes - steps };
}
