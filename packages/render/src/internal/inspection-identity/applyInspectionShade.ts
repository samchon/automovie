import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { applyRenderPass } from "../render-passes/applyRenderPass";
import { settleRequestPass } from "../render-passes/settleRequestPass";

/**
 * Apply a pass by its id and return the call that brings it to the scene's
 * current pose and the call that puts the scene's own materials back.
 *
 * A pass made of swapped materials follows the scene by itself, so its `update`
 * does nothing.
 */
export function applyInspectionShade(
  props: AutoMovieRenderInspection.IApplyShadeProps,
): AutoMovieRenderInspection.IApplyShadeResult {
  const { pass, values }: ReturnType<typeof settleRequestPass> =
    settleRequestPass(
      {
        shade: props.shade,
        settings:
          props.settings === undefined ? {} : { [props.shade]: props.settings },
      },
      props.passes,
    );
  const handle: IAutoMovieRenderModeHandle = applyRenderPass(
    props.scene,
    pass,
    values,
  );
  return {
    effects: handle.effects,
    update: handle.update ?? ((): void => {}),
    restore: handle.restore,
  };
}
