import type { IAutoMovieModel } from "@automovie/interface";
import { AutoMovieRenderPreparedModel, AutoMovieRenderSceneResource } from "@automovie/render";
import * as THREE from "three";

import { bakedFile } from "../stage/bakedFile";
import { lightSubject } from "../stage/lightSubject";
import { type IMountedView, mountView } from "../stage/mountView";

/** The view lives as long as its canvas. Only the person changes. */
export interface IPeopleView extends IMountedView {
  show(id: string, signal: AbortSignal): Promise<void>;
}

/** Keep the same camera distance for all the finished people. */
export function mountPerson(canvas: HTMLCanvasElement): IPeopleView {
  const scene = new THREE.Scene();
  lightSubject(scene);
  const view = mountView({
    canvas, scene, fov: 30,
    opening: { eye: { x: 0, y: 1.05, z: 4.2 }, target: { x: 0, y: 0.95, z: 0 } },
  });
  const release: (() => void)[] = [];
  function clear(): void {
    AutoMovieRenderSceneResource.reportRetirement(release.splice(0).reverse());
  }
  return {
    ...view,
    async show(id, signal): Promise<void> {
      signal.throwIfAborted();
      clear();
      view.redraw();
      const model = await bakedFile.load<IAutoMovieModel>("people", id, signal);
      if (signal.aborted) return;
      const template = AutoMovieRenderPreparedModel.prepare(model);
      release.push(() => template.dispose());
      try {
        const instance = template.instantiate();
        release.push(() => instance.dispose());
        scene.add(instance.model.object);
        release.push(() => { scene.remove(instance.model.object); });
        view.redraw();
      } catch (error) {
        clear();
        throw error;
      }
    },
    unmount(): void {
      try {
        view.unmount();
      } finally {
        clear();
      }
    },
  };
}
