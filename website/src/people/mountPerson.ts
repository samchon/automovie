import type { IAutoMovieModel } from "@automovie/interface";
import { AutoMovieRenderPreparedModel, AutoMovieRenderSceneResource } from "@automovie/render";
import * as THREE from "three";

import { bakedFile } from "../stage/bakedFile";
import { lightSubject } from "../stage/lightSubject";
import { type IMountedView, mountView } from "../stage/mountView";
import { FigureReader } from "./FigureReader";
import type { PersonRequest } from "./PersonRequest";

/** The view lives as long as its canvas. Only the person changes. */
export interface IPeopleView extends IMountedView {
  /** Load a person and announce the first frame copied to the canvas. */
  show(request: PersonRequest, signal: AbortSignal, drawn: (findings: string, copied: number) => void): Promise<void>;
}

/** Keep the same camera distance for all the finished people. */
export function mountPerson(canvas: HTMLCanvasElement): IPeopleView {
  const scene = new THREE.Scene();
  const figures = new FigureReader();
  lightSubject(scene);
  let firstFrame: ((copied: number) => void) | undefined;
  const view = mountView({
    canvas, scene, fov: 30,
    opening: { eye: { x: 0, y: 1.05, z: 4.2 }, target: { x: 0, y: 0.95, z: 0 } },
    onDrawn: (copied) => {
      const drawn = firstFrame;
      firstFrame = undefined;
      drawn?.(copied);
    },
  });
  const release: (() => void)[] = [];
  function clear(): void {
    firstFrame = undefined;
    AutoMovieRenderSceneResource.reportRetirement(release.splice(0).reverse());
  }
  return {
    ...view,
    async show(request, signal, drawn): Promise<void> {
      signal.throwIfAborted();
      clear();
      const { source } = request;
      if (typeof source === "string") figures.close();
      const result = typeof source === "string"
        ? { model: await bakedFile.load<IAutoMovieModel>("people", source, signal), findings: "" }
        : await figures.read({ request: request.id, figure: source }, signal);
      if (signal.aborted) return;
      if ("work" in result) request.receive(result.work, result.received);
      const { model, findings } = result;
      if (!model) throw new Error(findings || "This person could not be fitted and drawn.");
      const template = AutoMovieRenderPreparedModel.prepare(model);
      release.push(() => template.dispose());
      try {
        const instance = template.instantiate();
        release.push(() => instance.dispose());
        scene.add(instance.model.object);
        release.push(() => { scene.remove(instance.model.object); });
        firstFrame = (copied) => { if (!signal.aborted) drawn(findings, copied); };
        view.redraw();
      } catch (error) {
        clear();
        throw error;
      }
    },
    unmount(): void {
      figures.close();
      try {
        view.unmount();
      } finally {
        clear();
      }
    },
  };
}
