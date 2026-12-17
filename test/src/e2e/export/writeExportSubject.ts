import { AutoMovieExport } from "@automovie/exchange";
import type { IAutoMovieExportFile } from "@automovie/interface";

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
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
    {
      request: { ...exportRequest, target: { ...exportRequest.target, format } },
      source: exportSource,
    },
  );
  if (!admitted.success) throw new Error(JSON.stringify(admitted));
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  if (!plan.success) throw new Error(JSON.stringify(plan));
  const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
  if (!delivery.success || delivery.value.cleanupError)
    throw new Error(JSON.stringify(delivery));
  return JSON.stringify({
    files: delivery.value.files.map(
      (file: IAutoMovieExportFile): [string, number[]] => [
        file.name,
        Array.from(file.bytes),
      ],
    ),
    report: delivery.value.report,
  });
}
