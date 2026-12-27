import type * as Compiler from "@automovie/compiler";
import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "./digest.ts";
import { traceReach } from "./traceReach.ts";

interface ISource {
  AutoMovieCompiler: typeof Compiler.AutoMovieCompiler;
  createPersonGlass(stature: number, mass: number, variant: "base" | "bare"): IAutoMovieStaging;
}

/** Original seated transfer inputs. These runs count calls and give no comparison times. */
export const reach: IMotionWorkload<ISource> = {
  name: "reach",
  exact: true,
  inputs: [{ stature: ["1.75", "1.55"], variant: ["base", "bare"] }],
  load: (read) => read<ISource>("@automovie/compiler"),
  required: () => ["outputHash", "findingsHash", "counts"],
  async run({ AutoMovieCompiler, createPersonGlass }, { input, observe, report }) {
    const { stature, variant } = input;
    assert(stature === "1.75" || stature === "1.55");
    assert(variant === "base" || variant === "bare");
    assert(observe, "The reach comparison requires --owner-counts");
    const staging = createPersonGlass(Number(stature), stature === "1.75" ? 70 : 52, variant);
    const inputHash = digest(staging);
    const compiler = new AutoMovieCompiler({ observe });
    try {
      const { value, counts } = traceReach(() => compiler.staging.compile({ staging }));
      const findings = [...(value.success ? [] : value.errors), ...(value.warnings ?? [])];
      const fields = {
        inputHash, outputHash: digest(value), findingsHash: digest(findings), findings, counts,
        success: value.success,
      };
      if (!value.success || !counts.targets)
        report({ ...fields, outcome: "refused", errors: value.success ? ["No target answers"] : value.errors });
      else report({ ...fields, outcome: "measured" });
    } finally {
      compiler.close();
    }
  },
};
