import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { findRenderPass } from "../render-passes/findRenderPass";
import { readPassSettings } from "../render-passes/readPassSettings";

/**
 * The drawing the inspection hosts put an applied pass through: a pass that
 * opens a drawer of its own is drawn by it, every other one is a plain render
 * of the scene. A drawer is opened at the first frame of its pass and kept. A
 * host that cannot drive render targets, having no real WebGL renderer, always
 * takes the plain render.
 */
export function prepareShadeDrawImplementation(): AutoMovieRenderInspection.IPreparedShadeDraw {
  const drawers: Map<IAutoMovieRenderPass, IAutoMovieRenderPass.IDrawer> =
    new Map();
  let disposed: boolean = false;
  return {
    draw(props: AutoMovieRenderInspection.IDrawShadeProps): void {
      if (disposed) throw new Error("The shade draw was disposed.");
      const pass: IAutoMovieRenderPass = findRenderPass(
        props.shade,
        props.passes,
      );
      if (!props.webgl || pass.open === undefined) {
        props.renderer.render(props.scene, props.camera);
        return;
      }
      let drawer: IAutoMovieRenderPass.IDrawer | undefined = drawers.get(pass);
      if (drawer === undefined) {
        drawer = pass.open();
        drawers.set(pass, drawer);
      }
      drawer.draw({
        renderer: props.renderer,
        scene: props.scene,
        camera: props.camera,
        values: readPassSettings(pass, props.settings),
        width: props.width,
        height: props.height,
        ...(props.landmarks === undefined ? {} : { landmarks: props.landmarks }),
        ...(props.onLandmarks === undefined
          ? {}
          : { onLandmarks: props.onLandmarks }),
      });
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const drawer of drawers.values()) drawer.dispose();
      drawers.clear();
    },
  };
}
