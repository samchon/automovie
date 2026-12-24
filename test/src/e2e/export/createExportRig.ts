import type { IAutoMovieExportFile } from "@automovie/interface";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { createRigSubject } from "./createRigSubject";

/** Exercise an off-origin pivot, secondary influence bank or edited shape. */
export async function createExportRig(
  format: "glb" | "gltf",
  kind: "part" | "skeleton" | "eight" | "turn" | "expression" | "rest",
  recipient: string,
): Promise<readonly IAutoMovieExportFile[]> {
  const { exportRequest, exportSource } = createRigSubject(
    format,
    kind === "rest" ? "expression" : kind,
    recipient,
  );
  return (await deliverExport({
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
  })).files;
}
