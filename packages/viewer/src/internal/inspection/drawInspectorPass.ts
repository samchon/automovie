import type { IAutoMovieFilmOptics } from "@automovie/interface";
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
 * drawn camera first. Without optics it draws into the multisampled frame the
 * draw page uses. A second whose samples were drawn before, by
 * `sampleInspectorFrame`, shows their average, and any other one sample.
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
  const optics: IAutoMovieFilmOptics | undefined =
    props.sampled ?? instance.optics?.(seconds);
  function respond(): void {
    stages.response.draw({
      ...{ renderer, scene, camera, optics, seconds, width, height },
      ...(props.supersample === undefined
        ? {}
        : { supersample: props.supersample }),
      ...(props.sampled === undefined ? {} : { accumulated: true }),
      ...(traits.samples ? {} : { alpha: "coverage" as const }),
    });
  }
  // The samples of an average were drawn inside the indirect stage already.
  if (!traits.samples || props.sampled !== undefined) {
    respond();
    return;
  }
  stages.indirect.draw(
    {
      ...{ renderer, scene, camera, seconds, width, height },
      shading: instance.shading?.(seconds),
      optics: optics !== undefined,
      // The first and only sample of its layer.
      sample: 0,
    },
    optics === undefined && props.compositor !== null
      ? (): void =>
          stages.display.draw({ renderer, width, height }, respond)
      : respond,
  );
}
