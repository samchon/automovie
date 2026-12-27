import type { IAutoMovieModel } from "@automovie/interface";
import { AutoMovieRenderPreparedModel, AutoMovieRenderSceneResource } from "@automovie/render";
import * as THREE from "three";

import { bakedFile } from "../stage/bakedFile";
import { lightSubject } from "../stage/lightSubject";
import { type IMountedView, mountView } from "../stage/mountView";

/**
 * Fetch a finished person and draw them on a canvas of the page's one renderer.
 *
 * Every person is seen from the same distance, so a taller one looks taller.
 *
 * @param id The person.
 * @param canvas Where they are shown.
 */
export async function mountPerson(id: string, canvas: HTMLCanvasElement): Promise<Omit<IMountedView, "redraw">> {
  const model = await bakedFile.load<IAutoMovieModel>("people", id);
  const release: (() => void)[] = [];
  function dispose(): void {
    AutoMovieRenderSceneResource.reportRetirement(release.splice(0).reverse());
  }
  try {
    const template = AutoMovieRenderPreparedModel.prepare(model);
    release.push(() => template.dispose());
    const instance = template.instantiate();
    release.push(() => instance.dispose());
    const scene = new THREE.Scene();
    scene.add(instance.model.object);
    lightSubject(scene);
    const view = mountView({
      canvas, scene, fov: 30,
      opening: { eye: { x: 0, y: 1.05, z: 4.2 }, target: { x: 0, y: 0.95, z: 0 } },
    });
    return {
      turn: view.turn,
      reset: view.reset,
      unmount: () => {
        view.unmount();
        dispose();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
