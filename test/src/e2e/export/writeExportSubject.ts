import type { IAutoMovieExportFile } from "@automovie/interface";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { exportExpression } from "./exportExpression";
import * as tile from "./exportSubject";
import * as garment from "./garmentModule";

/** Serialize the entire small file set so the orchestrator compares every byte. */
export async function writeExportSubject(
  format: "glb" | "gltf",
  subject: "tile" | "expression" | "garment",
): Promise<string> {
  const { exportRequest, exportSource } = subject === "tile"
    ? tile
    : subject === "garment"
      ? garment
      : exportExpression;
  const { files, report } = await deliverExport({
    request: { ...exportRequest, target: { ...exportRequest.target, format } },
    source: exportSource,
  });
  return JSON.stringify({
    files: files.map((file: IAutoMovieExportFile): [string, number[]] => [
      file.name,
      Array.from(file.bytes),
    ]),
    report,
  });
}
