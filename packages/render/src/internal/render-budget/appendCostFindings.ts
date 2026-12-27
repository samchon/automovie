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
  );
  for (const { cost: key, unit, limit, value, verdict, owners } of judged.value) {
    if (limit === null) continue;
    if (value === null) {
      coverage.push({
        check,
        key,
        required: false,
        success: false,
        type: "unsupported",
        code: "not-measured",
        reason: `Nothing measured ${key} for this picture.`,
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
      message: `${key} is ${value} ${unit}, over its limit ${limit.maximum}${by === "" ? "" : `. Most of it: ${by}`}.`,
      witness: {
        rank: value,
        measurements: [{ name: key, value, limit: limit.maximum, unit }],
      },
    });
  }
  if (!judged.success)
    for (const source of judged.errors) {
      const key: string = source.path;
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
