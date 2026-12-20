import { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryMetaball as Artifact,
  IAutoMovieMesh,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
  AutoMovieVector3Tuple as Point,
} from "@automovie/interface";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { parseMetaballArtifact } from "./parseMetaballArtifact";

/** Replay each part independently and retain every partial extraction finding. */
export function reconstructMetaballs(
  json: string,
  options: AutoMovieGeometryMetaball.IOptions & Pick<IAutoMovieRecoveryOptions, "cancelled">,
): IAutoMovieRecoveryResult<Artifact.IReplay> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] = "metaball-replay-v1";
  const stop: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    const artifact: Artifact = parseMetaballArtifact(json);
    const result: Artifact.IReplay = { artifact, parts: [] };
    const diagnostics: string[] = [];
    let cancelled: boolean = false;
    for (const part of artifact.parts) {
      const row: Artifact.ISurface = {
        id: part.id,
        mesh: null,
        extraction: [],
        extractionResidual: null,
      };
      result.parts.push(row);
      if (part.termination === "cancelled") cancelled = true;
      if (part.termination !== "tolerance")
        diagnostics.push(part.id + ": " + part.termination, ...part.diagnostics);
      if (stop.requested || pollRecoveryCancellation(stop)) {
        row.extraction.push("cancelled");
        continue;
      }
      if (part.field === null) continue;
      const prepared: AutoMovieGeometryMetaball.IPrepared = AutoMovieGeometryMetaball.prepare(
        part.field,
      );
      const extracted: ReturnType<typeof prepared.extract> = prepared.extract(
        options,
      );
      if (!extracted.success)
        for (const e of extracted.errors)
          row.extraction.push(e.type + ": " + e.message);
      for (const e of extracted.warnings ??
        [])
        row.extraction.push(e.type + ": " + e.message);
      for (const warning of row.extraction)
        diagnostics.push(row.id + ": " + warning);
      const mesh: IAutoMovieMesh | null = extracted.value;
      row.mesh = mesh;
      if (mesh?.indices?.length) {
        let maximum: number = 0;
        const p: Point = [0, 0, 0];
        for (let i: number = 0; i < mesh.indices.length; i += 3) {
          p[0] = 0;
          p[1] = 0;
          p[2] = 0;
          for (let j: number = 0; j < 3; ++j)
            for (let k: number = 0; k < 3; ++k)
              p[k] = p[k]! + mesh.positions[3 * mesh.indices[i + j]! + k]! / 3;
          maximum = Math.max(maximum, Math.abs(prepared.density(p) - 1));
        }
        row.extractionResidual = maximum;
      }
    }
    if (cancelled || stop.requested)
      return interruptedRecovery<Artifact.IReplay>(operator, {
        ...recoveryCancellation(operator), value: result,
      });
    return completeRecovery(
      operator,
      diagnostics.length ? "partial" : "complete",
      result,
      [...artifact.registration.uncertainty, ...diagnostics],
    );
  } catch (error) {
    return terminateRecovery(operator, stop.callback ? "failed" : "refused", [
      String(error),
    ]);
  }
}
