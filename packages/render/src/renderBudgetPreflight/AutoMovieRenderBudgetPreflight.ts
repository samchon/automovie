import type {
  IAutoMovieAssessRenderBudgetProps,
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieRenderBudget,
  IAutoMovieRenderBudgetAssessment,
  IAutoMovieRenderBudgetEvidence,
  IAutoMovieRenderBudgetEvidenceProps,
  IAutoMovieRenderGraphicsIdentity,
  IAutoMovieRenderObservationAudit,
  IAutoMovieRenderObservationAuditRequest,
  IAutoMovieRenderTargetRenderer,
  IAutoMovieRenderTargetSettings,
  IAutoMovieRenderTargetSettingsOfShotProps,
  IAutoMovieResult,
  IAutoMovieSemanticMaskError,
} from "@automovie/interface";

import { appendCostFindings } from "../internal/render-budget/appendCostFindings";
import { judgeRenderCosts } from "../internal/render-budget/judgeRenderCosts";
import { measureRenderPicture } from "../internal/render-budget/measureRenderPicture";
import { recordGraphicsAllocations } from "../internal/render-budget/recordGraphicsAllocations";
import {
  assessRenderBudget,
} from "../internal/render-budget/assessRenderBudget";
import {
  auditRenderObservation,
} from "../internal/render-budget/auditRenderObservation";
import {
  renderBudgetEvidence,
} from "../internal/render-budget/renderBudgetEvidence";
import {
  renderBudgetRefusal,
} from "../internal/render-budget/renderBudgetRefusal";
import {
  renderTargetRendererOfGraphics,
} from "../internal/render-budget/renderTargetRendererOfGraphics";
import {
  renderTargetSettingsOfShot,
} from "../internal/render-budget/renderTargetSettingsOfShot";
import {
  selectRenderBudget,
} from "../internal/render-budget/selectRenderBudget";
import type { IAutoMovieRenderAllocations } from "./IAutoMovieRenderAllocations";
import type { IAutoMovieRenderCost } from "./IAutoMovieRenderCost";
import type { IAutoMovieRenderCostLimit } from "./IAutoMovieRenderCostLimit";
import type { IAutoMovieRenderCostVerdict } from "./IAutoMovieRenderCostVerdict";
import type { IAutoMovieRenderMeasurePictureProps } from "./IAutoMovieRenderMeasurePictureProps";

/** Assess render budgets before capture and judge what a drawn picture took. */
export class AutoMovieRenderBudgetPreflight {
  private constructor() {}

  /**
   * Record what a WebGL2 context allocates from now on. Call it once for a
   * context, before a renderer has uploaded anything through it.
   *
   * @param context The context to follow.
   * @returns Everything the context holds, at any later moment.
   */
  public static recordAllocations(
    context: WebGL2RenderingContext,
  ): IAutoMovieRenderAllocations {
    return recordGraphicsAllocations(context);
  }

  /**
   * Draw one picture and measure what it took: draw calls, triangles, lines and
   * points with the objects that submitted them, the time of the drawing, and
   * the memory of the context when its record is given.
   *
   * @param props The renderer, the scene and the drawing.
   * @returns What the drawing returned, and the costs.
   */
  public static measurePicture<Output>(
    props: IAutoMovieRenderMeasurePictureProps<Output>,
  ): { output: Output; costs: readonly IAutoMovieRenderCost[] } {
    return measureRenderPicture(props);
  }

  /**
   * Judge the costs of measured pictures by stated limits. A host may add any
   * cost of its own to the pictures and limit it by its name.
   *
   * @param pictures Costs of each picture.
   * @param limits What is allowed.
   * @param owners Most owners named for a cost over its limit.
   * @returns One verdict per cost. A limit on an unknown name is an error, and
   *   the others are judged all the same.
   */
  public static judgeCosts(
    pictures: readonly (readonly IAutoMovieRenderCost[])[],
    limits: readonly IAutoMovieRenderCostLimit[],
    owners?: number,
  ): IAutoMovieResult<
    readonly IAutoMovieRenderCostVerdict[],
    IAutoMovieConstraintError,
    readonly IAutoMovieRenderCostVerdict[]
  > {
    return judgeRenderCosts(pictures, limits, owners);
  }

  /**
   * Add the verdicts on the pictures of one sample to its diagnostics, as the
   * capture and the inspector do for a subject that states `costLimits`.
   *
   * @param packet What the sample's checks found, or undefined without any.
   * @param scope Name of the subject, for a sample without checks.
   * @param time The sample's time, for a sample without checks.
   * @param pictures Costs of each picture drawn of the sample.
   * @param limits What the production allows.
   * @returns The diagnostics with one finding for each cost over its limit.
   */
  public static tellCosts(
    packet: IAutoMovieInspectionDiagnostics | undefined,
    scope: string,
    time: IAutoMovieInspectionDiagnostics.ITime,
    pictures: readonly (readonly IAutoMovieRenderCost[])[],
    limits: readonly IAutoMovieRenderCostLimit[],
  ): IAutoMovieInspectionDiagnostics {
    return appendCostFindings(packet, scope, time, pictures, limits);
  }

  /** Compare the report cleared for capture with the scene actually observed. */
  public static auditObservation(
    props: IAutoMovieRenderObservationAuditRequest,
  ): IAutoMovieRenderObservationAudit {
    return auditRenderObservation(props);
  }

  /**
   * Convert an optional graphics probe into a target renderer identity. A
   * missing probe returns `null`; blank answered fields become `unknown`.
   *
   * @param graphics The capture host's graphics probe, if available.
   * @returns The target renderer identity or `null` when no probe ran.
   */
  public static targetRendererOfGraphics(
    graphics: IAutoMovieRenderGraphicsIdentity | null | undefined,
  ): IAutoMovieRenderTargetRenderer | null {
    return renderTargetRendererOfGraphics(graphics);
  }

  /**
   * Project a compiled shot's intended renderer settings. Its scene
   * environment supplies tone mapping, exposure and shadow policy; absent an
   * environment, delivery tone mapping, exposure one and disabled shadows are
   * used.
   *
   * @param props The shot and caller-supplied target dimensions and delivery.
   * @returns The projected render-target settings.
   */
  public static targetSettingsOfShot(
    props: IAutoMovieRenderTargetSettingsOfShotProps,
  ): IAutoMovieRenderTargetSettings {
    return renderTargetSettingsOfShot(props);
  }

  /**
   * Select the first declared budget for a tier. Missing declarations return
   * `null`; duplicate tiers are not validated.
   *
   * @param budgets The production's declared render budgets.
   * @param tier The tier being rendered.
   * @returns The first matching budget or `null` when none is declared.
   */
  public static selectBudget(
    budgets: readonly IAutoMovieRenderBudget[] | undefined,
    tier: string,
  ): IAutoMovieRenderBudget | null {
    return selectRenderBudget(budgets, tier);
  }

  /**
   * Measure one supplied compiled shot against its budget and supplied target
   * observations. No draw, capture-host acquisition or texture allocation is
   * performed; a missing renderer returns `not-run`.
   *
   * @param props The shot, budget, renderer, settings, assets and observations.
   * A refused mask or shadow policy leaves a not-run assessment with the original findings.
   */
  public static assessBudget(
    props: IAutoMovieAssessRenderBudgetProps,
  ): IAutoMovieResult<IAutoMovieRenderBudgetAssessment, IAutoMovieSemanticMaskError | IAutoMovieConstraintError> {
    return assessRenderBudget(props);
  }

  /**
   * Fold supplied assessments into a deterministic tier evidence value. The
   * assessments must already target the selected tier's declared budget.
   *
   * @param props The tier, declared budgets and one assessment per shot.
   * @returns The sorted evidence aggregate and its content digest.
   */
  public static budgetEvidence(
    props: IAutoMovieRenderBudgetEvidenceProps,
  ): IAutoMovieRenderBudgetEvidence {
    return renderBudgetEvidence(props);
  }

  /**
   * Format over-budget or unknown texture-storage findings as a diagnostic.
   * It raises no job refusal and does not verify report provenance.
   *
   * @param evidence The caller-supplied budget evidence.
   * @returns The diagnostic, or `null` when neither condition is recorded.
   */
  public static budgetRefusal(
    evidence: IAutoMovieRenderBudgetEvidence,
  ): string | null {
    return renderBudgetRefusal(evidence);
  }
}
