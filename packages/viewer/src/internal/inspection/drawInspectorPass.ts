import {
  AutoMovieRenderPass,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderPass,
} from "@automovie/render";

import type { IInspectorPassDrawProps } from "./IInspectorPassDrawProps";
import type { IInspectorStages } from "./IInspectorStages";

/**
 * Draw the placed subject at `seconds` onto the canvas in a pass, by what the
 * pass states of its picture, as the draw page does.
 *
 * A pass with the film's response goes through the subject's optics. When it
 * averages samples too, that stage runs inside the indirect stage, which admits
 * the subject's `shading` at the second against its optics, bakes probes when
 * their revision changed and measures the occlusion of indirect light for the
 * drawn camera first, so a shaded subject's paused frame shows what a delivered
 * single-sample frame of that second shows. A shutter or lens is drawn as its
 * one sample: the interactive page does not accumulate sub-frame samples.
 *
 * Any other pass is drawn by its own drawer, or as a plain render of the scene
 * without a WebGL renderer.
 */
export function drawInspectorPass(
  stages: IInspectorStages,
  props: IInspectorPassDrawProps,
): void {
  const { renderer, instance, camera, seconds, width, height }: IInspectorPassDrawProps =
    props;
  const { scene }: IAutoMovieRenderDrawScene = instance;
  const traits: IAutoMovieRenderPass.ISettledTraits = AutoMovieRenderPass.traits(
    props.pass,
  );
  if (!traits.response) {
    if (props.compositor === null) renderer.render(scene, camera);
    else
      stages.shade.draw({
        renderer: props.compositor,
        webgl: true,
        scene,
        camera,
        shade: props.pass.id,
        ...(props.settings === undefined ? {} : { settings: props.settings }),
        ...(instance.passes === undefined ? {} : { passes: instance.passes }),
        width,
        height,
      });
    return;
  }
  const optics:
    | ReturnType<NonNullable<IAutoMovieRenderDrawScene["optics"]>>
    | undefined = instance.optics?.(seconds);
  function respond(): void {
    stages.response.draw({
      ...{ renderer, scene, camera, optics, seconds, width, height },
      ...(traits.samples ? {} : { alpha: "coverage" as const }),
    });
  }
  if (!traits.samples) {
    respond();
    return;
  }
  stages.indirect.draw(
    {
      ...{ renderer, scene, camera, seconds, width, height },
      shading: instance.shading?.(seconds),
      optics: optics !== undefined,
      sample: 0,
    },
    respond,
  );
}
