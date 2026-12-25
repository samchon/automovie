import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieResult,
} from "@automovie/interface";

import { appendCostFindings } from "../internal/render-budget/appendCostFindings";
import { judgeRenderCosts } from "../internal/render-budget/judgeRenderCosts";
import { measureRenderPicture } from "../internal/render-budget/measureRenderPicture";
import { recordGraphicsAllocations } from "../internal/render-budget/recordGraphicsAllocations";
import type { IAutoMovieRenderAllocations } from "./IAutoMovieRenderAllocations";
import type { IAutoMovieRenderCost } from "./IAutoMovieRenderCost";
import type { IAutoMovieRenderCostLimit } from "./IAutoMovieRenderCostLimit";
import type { IAutoMovieRenderCostVerdict } from "./IAutoMovieRenderCostVerdict";
import type { IAutoMovieRenderMeasurePictureProps } from "./IAutoMovieRenderMeasurePictureProps";

/** Measure and judge what a drawn picture took. */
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
}
