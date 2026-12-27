import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "./digest.ts";
import { keptBytes } from "./keptBytes.ts";
import { measure } from "./measure.ts";
import { sessionCounts } from "./sessionCounts.ts";

const SCENES = [
  "cart1",
  "cart2",
  "cart4",
  "cart8",
  "shared-hit",
  "shared-miss",
  "named-hit",
  "named-miss",
  "carry",
] as const;

interface ISource {
  planTrials(scene: (typeof SCENES)[number], counting: boolean): {
    readonly stage: unknown;
    run(): { answer: unknown; calls: Readonly<Record<string, number>> };
  };
}

/** Isolate the warmed movement trials from later compiler and support fixtures. */
export const plan: IMotionWorkload<ISource> = {
  name: "plan",
  exact: true,
  inputs: [{ scene: SCENES }],
  cases: () => ["warm"],
  load: (read) => read<ISource>("@automovie/kinematics"),
  required: () => ["outputHash", "timing"],
  async run(source, { input, observe, report, enter }) {
    const scene = SCENES.find((name) => name === input.scene);
    assert(scene, "Unknown movement trial");
    enter?.("warm");
    const { stage, run } = source.planTrials(scene, observe !== undefined);
    const inputHash = digest(stage);
    const before = keptBytes();
    const { value: { value, timing }, calls } = await sessionCounts(observe !== undefined, () => measure(run));
    report({
      case: "warm",
      outcome: "measured",
      inputHash,
      outputHash: digest(value.answer),
      timing,
      direct: value.calls,
      calls,
      openBytes: keptBytes() - before,
      rss: process.memoryUsage().rss,
    });
  },
};
