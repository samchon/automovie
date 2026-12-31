import { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
} from "../contracts";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { parseMetaballArtifact } from "./parseMetaballArtifact";

/** Replay each part independently and retain every partial extraction finding. */
export function reconstructMetaballs(
  json: string,
  options: Omit<AutoMovieGeometryMetaball.IOptions, "retain"> & Pick<IAutoMovieRecoveryOptions, "cancelled">,
): IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IReplay> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] = "metaball-replay-v1";
  const stop: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    const diagnostics: string[] = [];
    const findings: IAutoMovieRecoveryError[] = [];
    const artifact: IAutoMovieRecoveryMetaball = parseMetaballArtifact(json, diagnostics);
    const result: IAutoMovieRecoveryMetaball.IReplay = { artifact, parts: [] };
    let cancelled: boolean = false;
    for (const part of artifact.parts) {
      const row: IAutoMovieRecoveryMetaball.ISurface = {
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
      // Each field is extracted once and then dropped.
      const extracted: ReturnType<typeof prepared.extract> = prepared.extract(
        { ...options, retain: false },
      );
      if (!extracted.success)
        for (const e of extracted.errors) {
          const text: string = e.type + ": " + e.message;
          row.extraction.push(text);
          findings.push(
            recoveryFinding(`${operator}.${row.id}`, "failed", text),
          );
        }
      for (const e of extracted.warnings ?? []) {
        const text: string = e.type + ": " + e.message;
        row.extraction.push(text);
        findings.push(
          recoveryFinding(`${operator}.${row.id}`, "coverage", text),
        );
      }
      const mesh: IAutoMovieMesh | null = extracted.value;
      row.mesh = mesh;
      if (mesh?.indices?.length) {
        let maximum: number = 0;
        const p: AutoMovieVector3Tuple = [0, 0, 0];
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
    if (cancelled || stop.requested) {
      const priorWarnings: IAutoMovieRecoveryError[] = [
        ...artifact.registration.uncertainty,
        ...diagnostics,
      ].map(
        (reason: string): IAutoMovieRecoveryError =>
          recoveryFinding(operator, "coverage", reason),
      );
      const priorErrors: IAutoMovieRecoveryError[] = [];
      for (const finding of findings)
        if (finding.severity === "warning") priorWarnings.push(finding);
        else priorErrors.push(finding);
      const cancel = recoveryCancellation(operator);
      return interruptedRecovery<IAutoMovieRecoveryMetaball.IReplay>(operator, {
        success: false,
        value: result,
        errors: [...priorErrors, ...cancel.errors],
        ...(priorWarnings.length === 0 ? {} : { warnings: priorWarnings }),
      });
    }
    return completeRecovery(
      operator,
      diagnostics.length || findings.length ? "partial" : "complete",
      result,
      [...artifact.registration.uncertainty, ...diagnostics],
      findings,
    );
  } catch (error) {
    return terminateRecovery(operator, stop.callback ? "failed" : "refused", [
      String(error),
    ]);
  }
}
