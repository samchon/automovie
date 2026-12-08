import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import type { IInspectorBeauty } from "./IInspectorBeauty";
import type { IInspectorBeautyDrawProps } from "./IInspectorBeautyDrawProps";

/**
 * Draw the placed subject's beauty picture at `seconds` onto the canvas.
 *
 * The response stage runs inside the indirect stage, which admits the
 * subject's `shading` at the second against its optics, bakes probes when
 * their revision changed and measures the occlusion of indirect light for the
 * drawn camera first, so a shaded subject's paused frame shows what a
 * delivered single-sample frame of that second shows. Without optics the
 * response stage draws the scene straight to the canvas under the renderer's
 * own curve. A shutter or lens is drawn as its one sample: the interactive page
 * does not accumulate sub-frame samples.
 */
export function drawInspectorBeauty(
  beauty: IInspectorBeauty,
  props: IInspectorBeautyDrawProps,
): void {
  const { renderer, instance, camera, seconds, width, height }: IInspectorBeautyDrawProps =
    props;
  const optics:
    | ReturnType<NonNullable<IAutoMovieRenderDrawScene["optics"]>>
    | undefined = instance.optics?.(seconds);
  beauty.indirect.draw(
    {
      renderer,
      scene: instance.scene,
      camera,
      shading: instance.shading?.(seconds),
      optics: optics !== undefined,
      seconds,
      width,
      height,
      sample: 0,
    },
    (): void =>
      beauty.response.draw({
        renderer,
        scene: instance.scene,
        camera,
        optics,
        seconds,
        width,
        height,
      }),
  );
}
