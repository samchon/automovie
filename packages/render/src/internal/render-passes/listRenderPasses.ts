import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { CAPTURE_PLAN_KEYS } from "../capture-host/CAPTURE_PLAN_KEYS";
import { PASS_ID } from "./PASS_ID";
import { RENDER_PASSES } from "./RENDER_PASSES";
import { keepsPassSettings } from "./keepsPassSettings";

/**
 * Every pass of a subject: the built-in ones in their order, each by the
 * subject's own when that widens it, then the subject's others.
 *
 * A pass's settings stand in a request under its id, so an id must be new among
 * the passes and among the request's keys.
 *
 * @throws When an own pass has an id that is taken or that no request can hold,
 *   or widens a built-in one without keeping its settings.
 */
export function listRenderPasses(
  own: readonly IAutoMovieRenderPass[] = [],
): readonly IAutoMovieRenderPass[] {
  if (own.length === 0) return RENDER_PASSES;
  const passes: IAutoMovieRenderPass[] = [...RENDER_PASSES];
  for (const pass of own) {
    if (!PASS_ID.test(pass.id))
      throw new Error(
        `The subject's pass "${pass.id}" needs an id of letters and digits, with dots, hyphens and underscores between them`,
      );
    const taken: number = passes.findIndex(
      ({ id }: IAutoMovieRenderPass): boolean => id === pass.id,
    );
    if (pass.widens === true && RENDER_PASSES.includes(passes[taken]!)) {
      if (!keepsPassSettings(pass, passes[taken]!))
        throw new Error(
          `The subject's pass "${pass.id}" lacks a setting or a value of the built-in one`,
        );
      passes[taken] = pass;
      continue;
    }
    if (taken !== -1)
      throw new Error(`The subject's pass "${pass.id}" has the id of another pass`);
    if (CAPTURE_PLAN_KEYS.includes(pass.id))
      throw new Error(`The subject's pass "${pass.id}" has the name of a request key`);
    passes.push(pass);
  }
  return passes;
}
