import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { CAPTURE_PLAN_KEYS } from "../capture-host/CAPTURE_PLAN_KEYS";
import type { IPreparedRenderPasses } from "./IPreparedRenderPasses";
import { PASS_ID } from "./PASS_ID";
import { RENDER_PASSES } from "./RENDER_PASSES";
import { keepsPassSettings } from "./keepsPassSettings";

const PREPARED: WeakMap<
  readonly IAutoMovieRenderPass[],
  IPreparedRenderPasses
> = new WeakMap();

const NONE: readonly IAutoMovieRenderPass[] = [];

/**
 * Check a subject's passes and index them with the built-in ones. The result is
 * kept for the list and reused while the list holds the same passes, so a
 * paint does not check them again.
 *
 * A pass's settings stand in a request under its id, so an id must be new among
 * the passes and among the request's keys.
 *
 * @throws When an own pass has an id that is taken or that no request can hold,
 *   or widens a built-in one without keeping its settings.
 */
export function prepareRenderPasses(
  own: readonly IAutoMovieRenderPass[] = NONE,
): IPreparedRenderPasses {
  const kept: IPreparedRenderPasses | undefined = PREPARED.get(own);
  if (
    kept !== undefined &&
    kept.own.length === own.length &&
    kept.own.every(
      (pass: IAutoMovieRenderPass, i: number): boolean => pass === own[i],
    )
  )
    return kept;

  const passes: IAutoMovieRenderPass[] = [...RENDER_PASSES];
  const positions: Map<string, number> = new Map();
  for (const [index, pass] of passes.entries()) positions.set(pass.id, index);
  for (const pass of own) {
    const id: string = pass.id;
    if (!PASS_ID.test(id))
      throw new Error(
        `The subject's pass "${id}" needs an id of letters and digits, with dots, hyphens and underscores between them`,
      );
    const taken: number | undefined = positions.get(id);
    if (
      pass.widens === true &&
      taken !== undefined &&
      passes[taken] === RENDER_PASSES[taken]
    ) {
      if (!keepsPassSettings(pass, passes[taken]!))
        throw new Error(
          `The subject's pass "${id}" lacks a setting or a value of the built-in one`,
        );
      passes[taken] = pass;
      continue;
    }
    if (taken !== undefined)
      throw new Error(`The subject's pass "${id}" has the id of another pass`);
    if (CAPTURE_PLAN_KEYS.includes(id))
      throw new Error(`The subject's pass "${id}" has the name of a request key`);
    positions.set(id, passes.length);
    passes.push(pass);
  }
  const prepared: IPreparedRenderPasses = {
    own: [...own],
    passes: own.length === 0 ? RENDER_PASSES : Object.freeze(passes),
    positions,
  };
  PREPARED.set(own, prepared);
  return prepared;
}
