import { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  AutoMovieVector3Tuple as Point,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMetaball as Artifact,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "../contracts";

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
    const diagnostics: string[] = [];
    const artifact: Artifact = parseMetaballArtifact(json, diagnostics);
    const result: Artifact.IReplay = { artifact, parts: [] };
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
        diagnostics.push(part.id + ": " + part.termination);
      for (const reason of part.diagnostics)
        if (reason !== part.termination)
          diagnostics.push(part.id + ": " + reason);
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
        const pos = mesh.positions;
        const idx = mesh.indices;
        const idxLen: number = idx.length;
        for (let i: number = 0; i < idxLen; i += 3) {
          const o0: number = 3 * idx[i]!;
          const o1: number = 3 * idx[i + 1]!;
          const o2: number = 3 * idx[i + 2]!;
          p[0] = pos[o0]! / 3 + pos[o1]! / 3 + pos[o2]! / 3;
          p[1] = pos[o0 + 1]! / 3 + pos[o1 + 1]! / 3 + pos[o2 + 1]! / 3;
          p[2] = pos[o0 + 2]! / 3 + pos[o1 + 2]! / 3 + pos[o2 + 2]! / 3;
          const res: number = Math.abs(prepared.density(p) - 1);
          if (res > maximum) maximum = res;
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
