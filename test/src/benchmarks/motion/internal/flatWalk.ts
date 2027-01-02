import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digestValue } from "./digestValue.ts";
import { loadCast } from "./loadCast.ts";
import { measure } from "./measure.ts";
import { withCompiler } from "./withCompiler.ts";

/** One public flat walk and one cold request per process. Keep declaration and consumption outside the clock. */
export const flatWalk: IMotionWorkload<loadCast.ISource> = {
  name: "flat-walk",
  inputs: [{ request: ["motion", "checked"] }],
  load: loadCast,
  required: () => ["compileMs", "outputHash", "findingsHash"],
  async run(source, { input, progress, report, observe }) {
    const { request } = input;
    assert(request === "motion" || request === "checked");
    assert(progress && !observe);
    progress("declare");
    withCompiler(source.compiler, (compiler) => {
      const { person, sdkFrames, sdkStage, motions } = source;
      const body = "person-0";
      const root = (z: number): IAutoMovieRigidTransform => ({
        position: { x: 0, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
      // Four alternating swings over 1.25 m. These are authored root keys, not planted contacts.
      const step = (side: "left" | "right", from: number, to: number, off = 0.125) => ({
        side, seconds: { off, mid: 0.25, land: 0.25 },
        off: root(from), mid: root((from + to) / 2), land: root(to),
      });
      const staging = sdkStage(compiler, {
        id: "flat-walk", floor: 14, people: [{ id: body, human: person, at: { x: 0, z: 0 } }],
        end: sdkFrames.moment("walk/end"),
        statements: [motions.AutoMovieMotionWalk.flat({
          id: "walk", from: sdkFrames.moment("start"), body,
          steps: [
            step("left", 0, 0.25, 0.25), step("right", 0.25, 0.625),
            step("left", 0.625, 1), step("right", 1, 1.25),
          ],
          settle: { seconds: 0.25, place: root(1.25) },
        })],
      });
      const inputHash = digestValue({ person, staging });
      progress(request);
      const { value: result, timing } = measure(() => request === "motion"
        ? compiler.staging.motion({ staging })
        : compiler.staging.compile({ staging }));
      progress("consume");
      const findings = [...(result.success ? [] : result.errors), ...(result.warnings ?? [])];
      const value = result.value;
      const motion = value && ("motion" in value ? value.motion : value);
      report({
        outcome: result.success ? "measured" : "refused", inputHash,
        compileMs: timing.wallMs, cpuMs: timing.cpuMs,
        findings, findingsHash: digestValue(findings),
        outputHash: digestValue(motion),
        ...(value && "motion" in value && { reportHash: digestValue(value.report) }),
      });
    }, observe);
    progress("closed");
  },
};
