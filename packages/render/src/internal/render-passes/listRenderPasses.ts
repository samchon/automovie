import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { CAPTURE_PLAN_KEYS } from "../capture-host/CAPTURE_PLAN_KEYS";
import { PASS_ID } from "./PASS_ID";
import { RENDER_PASSES } from "./RENDER_PASSES";

/**
 * Every pass of a subject: the built-in ones in their order, then its own.
 *
 * A pass's settings stand in a request under its id, so an id must be new among
 * the passes and among the request's keys.
 *
 * @throws When an own pass has an id that is taken or that no request can hold.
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
    if (passes.some(({ id }: IAutoMovieRenderPass): boolean => id === pass.id))
      throw new Error(`The subject's pass "${pass.id}" has the id of another pass`);
    if (CAPTURE_PLAN_KEYS.includes(pass.id))
      throw new Error(`The subject's pass "${pass.id}" has the name of a request key`);
    passes.push(pass);
  }
  return passes;
}
