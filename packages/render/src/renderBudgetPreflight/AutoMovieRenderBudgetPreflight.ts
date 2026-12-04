import type {
  IAutoMovieAssessRenderBudgetProps,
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
} from "@automovie/interface";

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

/** Assess render budgets before capture. */
export class AutoMovieRenderBudgetPreflight {
  private constructor() {}

  /** Compare the report cleared for capture with the scene actually observed. */
  public static auditObservation(
    props: IAutoMovieRenderObservationAuditRequest,
  ): IAutoMovieRenderObservationAudit {
    return auditRenderObservation(props);
  }

  /**
   * Resolve a renderer identity from a graphics probe.
   *
   * Return null for a missing probe and use `unknown` for blank fields.
   */
  public static targetRendererOfGraphics(
    graphics: IAutoMovieRenderGraphicsIdentity | null | undefined,
  ): IAutoMovieRenderTargetRenderer | null {
    return renderTargetRendererOfGraphics(graphics);
  }

  /**
   * Use the shot's environment to select renderer settings.
   *
   * Without an environment, use delivery tone mapping, exposure 1 and
   * disabled shadows.
   */
  public static targetSettingsOfShot(
    props: IAutoMovieRenderTargetSettingsOfShotProps,
  ): IAutoMovieRenderTargetSettings {
    return renderTargetSettingsOfShot(props);
  }

  /** Select the first budget for the tier, or null if none matches. */
  public static selectBudget(
    budgets: readonly IAutoMovieRenderBudget[] | undefined,
    tier: string,
  ): IAutoMovieRenderBudget | null {
    return selectRenderBudget(budgets, tier);
  }

  /**
   * Assess a shot against its budget using supplied observations.
   *
   * Use no draw or texture allocation. A missing renderer yields `not-run`.
   */
  public static assessBudget(
    props: IAutoMovieAssessRenderBudgetProps,
  ): IAutoMovieRenderBudgetAssessment {
    return assessRenderBudget(props);
  }

  /**
   * Aggregate assessments for the selected budget tier.
   *
   * Every assessment must target the selected tier's declared budget.
   */
  public static budgetEvidence(
    props: IAutoMovieRenderBudgetEvidenceProps,
  ): IAutoMovieRenderBudgetEvidence {
    return renderBudgetEvidence(props);
  }

  /**
   * Format budget overruns or unknown texture storage as a diagnostic.
   *
   * Return null if neither is recorded. The caller owns report provenance.
   */
  public static budgetRefusal(
    evidence: IAutoMovieRenderBudgetEvidence,
  ): string | null {
    return renderBudgetRefusal(evidence);
  }
}
