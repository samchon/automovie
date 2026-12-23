import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { appliesPassParameter } from "../../internal/render-passes/appliesPassParameter";
import { describeRenderPasses } from "../../internal/render-passes/describeRenderPasses";
import { listRenderPasses } from "../../internal/render-passes/listRenderPasses";
import { readPassSettings } from "../../internal/render-passes/readPassSettings";
import { readPassTraits } from "../../internal/render-passes/readPassTraits";
import { writePassSettings } from "../../internal/render-passes/writePassSettings";
import type { IAutoMovieRenderPass } from "./IAutoMovieRenderPass";

/** The ways to draw a scene's surfaces and the text of their settings. */
export namespace AutoMovieRenderPass {
  /**
   * List every pass a subject can be drawn in: the built-in ones in their
   * order, then its own. The first is drawn when a request names none.
   *
   * @throws When a subject's pass has the id of another pass or of a request
   *   key, or an id that no request can hold.
   */
  export function list(
    own?: readonly IAutoMovieRenderPass[],
  ): readonly IAutoMovieRenderPass[] {
    return listRenderPasses(own);
  }

  /** What a pass states of its picture, with its defaults. */
  export function traits(
    pass: Pick<IAutoMovieRenderPass, "traits" | "transparent">,
  ): IAutoMovieRenderPass.ISettledTraits {
    return readPassTraits(pass);
  }

  /**
   * Describe every pass as data: the built-in ones in their order, then the
   * subject's own. The first is drawn when a request names none.
   *
   * @throws When a subject's pass has the id of another pass or of a request
   *   key, or an id that no request can hold.
   */
  export function describe(
    own?: readonly IAutoMovieRenderPass[],
  ): IAutoMovieInspectionPass[] {
    return describeRenderPasses(own);
  }

  /**
   * Read the settings of a pass from a request's text, each missing one by its
   * default.
   *
   * @throws When a value is not one its parameter takes, naming both.
   */
  export function read(
    pass: Pick<IAutoMovieInspectionPass, "id" | "parameters">,
    text?: string | null,
  ): IAutoMovieInspectionPass.IValues {
    return readPassSettings(pass, text);
  }

  /**
   * Write settings as the text `read` reads, or null when every one of them is
   * the default. A parameter left out has its default.
   *
   * @throws When a value is not one its parameter takes, or the pass has no
   *   such parameter.
   */
  export function write(
    pass: Pick<IAutoMovieInspectionPass, "id" | "parameters">,
    values: IAutoMovieInspectionPass.IValues,
  ): string | null {
    return writePassSettings(pass, values);
  }

  /** Whether a pass reads a parameter under the given values. */
  export function applies(
    parameter: IAutoMovieInspectionPass.IParameter,
    values: IAutoMovieInspectionPass.IValues,
  ): boolean {
    return appliesPassParameter(parameter, values);
  }
}
