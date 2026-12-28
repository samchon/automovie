import type {
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import type { IAutoMovieRenderCostLimit } from "../../renderBudgetPreflight/IAutoMovieRenderCostLimit";
import { judgeRenderCosts } from "./judgeRenderCosts";

/**
 * Tell in a sample's diagnostics how the costs of its pictures stand to the
 * stated limits: a finding for each one that is over, and coverage for every
 * limit.
 */
export function appendCostFindings(
  packet: IAutoMovieInspectionDiagnostics | undefined,
  scope: string,
  time: IAutoMovieInspectionDiagnostics.ITime,
  pictures: readonly (readonly IAutoMovieRenderCost[])[],
  limits: readonly IAutoMovieRenderCostLimit[],
): IAutoMovieInspectionDiagnostics {
  const check: string = "budget";
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const judged: ReturnType<typeof judgeRenderCosts> = judgeRenderCosts(
    pictures,
    limits,
    OWNERS,
    false,
  );
  // Reserve unknown paths first. A host may use any string as a cost name.
  const used: Set<string> = new Set();
  for (const row of packet?.coverage ?? [])
    if (row.check === check) used.add(row.key);
  const reserved: Set<string> = new Set(limits.map(({ cost }) => cost));
  const next: Map<string, number> = new Map();
  function claim(name: string): string {
    let key: string = name;
    let ordinal: number = next.get(name) ?? 1;
    if (used.has(key)) {
      do {
        key = JSON.stringify([name, ++ordinal]);
      } while (used.has(key) || reserved.has(key));
    }
    next.set(name, ordinal);
    used.add(key);
    return key;
  }
  const unknown = judged.success
    ? []
    : judged.errors.map((source) => ({ source, key: claim(source.path) }));
  for (const { cost, unit, limit, value, verdict, owners } of judged.value) {
    if (limit === null) continue;
    const key: string = claim(cost);
    if (value === null) {
      coverage.push({
        check,
        key,
        required: false,
        success: false,
        type: "unsupported",
        code: "not-measured",
        reason: `Nothing measured ${cost} for this picture.`,
      });
      continue;
    }
    coverage.push({ check, key, required: false, success: true });
    if (verdict !== "over") continue;
    const by: string = owners
      .map((owner): string => `${owner.name} ${owner.value ?? "unknown"}`)
      .join("; ");
    findings.push({
      check,
      key,
      code: "over-limit",
      paths: [],
      category: limit.blocks === true ? "error" : "warning",
      confidence: "confirmed",
      message: `${cost} is ${value} ${unit}, over its limit ${limit.maximum}${by === "" ? "" : `. Most of it: ${by}`}.`,
      witness: {
        rank: value,
        measurements: [{ name: cost, value, limit: limit.maximum, unit }],
      },
    });
  }
  for (const { key, source } of unknown) {
    coverage.push({ check, key, required: false, success: true });
    findings.push({
      check,
      key,
      code: "unknown-cost",
      paths: [],
      category: "warning",
      confidence: "confirmed",
      message: source.reason,
      witness: {},
      source,
    });
  }
  return {
    ...packet,
    scope: packet?.scope ?? scope,
    time: packet?.time ?? time,
    findings: [...(packet?.findings ?? []), ...findings],
    coverage: [...(packet?.coverage ?? []), ...coverage],
  };
}

/** Most owners one finding names; a reader follows the largest first. */
const OWNERS: number = 10;
