import { AutoMovieExport } from "@automovie/exchange";
import type { IAutoMovieExportFile } from "@automovie/interface";
import assert from "node:assert/strict";

import { createRigSubject } from "./createRigSubject";

/** Exercise an off-origin pivot, secondary influence bank or edited shape. */
export async function createExportRig(
  format: "glb" | "gltf",
  kind: "part" | "skeleton" | "eight" | "turn" | "expression" | "rest",
): Promise<readonly IAutoMovieExportFile[]> {
  const { exportRequest, exportSource } = createRigSubject(
    format,
    kind === "rest" ? "expression" : kind,
  );
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
    {
      request: kind === "rest"
        ? {
            ...exportRequest,
            evaluation: { type: "rest" },
            required: ["geometry", "skin", "influences", "morph"],
            allow: [],
            budgets: [],
          }
        : exportRequest,
      source: exportSource,
    },
  );
  assert.ok(admitted.success, JSON.stringify(admitted));
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(delivery.success && !delivery.value.cleanupError);
  return delivery.value.files;
}
