import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import {
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneResource,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import * as THREE from "three";

import { ViewReach } from "../../stage/ViewReach";
import { viewAngles } from "../../stage/viewAngles";
import type { IGalleryCard } from "../structures/IGalleryCard";
import { GalleryArchetype } from "./GalleryArchetype";

/**
 * One archetype as a card of the object gallery draws it: its first kind at the
 * middle of every band, on the viewport ground, seen from the three-quarter
 * view and framed to its size, turning on request.
 */
export namespace GalleryCard {
  /**
   * Build the card of a producer.
   *
   * @param subject The producer's export name.
   * @param variant Its first kind, or the empty text when it has none.
   * @returns The card.
   */
  export function build(subject: string, variant: string): IAutoMovieResult<IGalleryCard, IAutoMovieError, null> {
    const prepared = GalleryArchetype.build({
      subject,
      variant,
      seed: null,
      state: {},
      affordances: false,
    });
    if (!prepared.success) return { ...prepared, value: null };
    const built = prepared.value;
    const model: IAutoMovieRenderModelObject =
      AutoMovieRenderSceneLayout.buildModel(built.archetype);
    const scene: THREE.Scene = new THREE.Scene();
    const style: CSSStyleDeclaration = getComputedStyle(
      document.documentElement,
    );
    scene.background = new THREE.Color(
      style.getPropertyValue("--am-viewport").trim() || "#e9ebef",
    );
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8d8a83, 1.3));
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight(
      0xffffff,
      1.4,
    );
    sun.position.set(2, 4, 3);
    scene.add(sun);

    // The model turns about the middle of its footprint.
    const box: THREE.Box3 = new THREE.Box3().setFromObject(model.object);
    const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
    const pivot: THREE.Group = new THREE.Group();
    model.object.position.sub(new THREE.Vector3(centre.x, 0, centre.z));
    pivot.add(model.object);
    scene.add(pivot);

    // A model without a drawn part still has a size to frame.
    const size: number = Math.max(1e-3, box.getSize(new THREE.Vector3()).length());
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(30, 4 / 3);
    ViewReach.fitDepth(camera, size / 2, size * 1.9);
    const target: THREE.Vector3 = new THREE.Vector3(0, centre.y, 0);
    const { azimuth, elevation }: viewAngles.IAngles = viewAngles("three-quarter");
    camera.position
      .setFromSphericalCoords(
        size * 1.9,
        THREE.MathUtils.degToRad(90 - elevation),
        THREE.MathUtils.degToRad(azimuth),
      )
      .add(target);
    camera.lookAt(target);

    const value: IGalleryCard = {
      scene,
      camera,
      turn: (radians: number): void => {
        pivot.rotation.y = radians;
      },
      dispose: AutoMovieRenderSceneResource.createSubtreeRetirement(
        model.object,
      ),
    };
    return { ...prepared, value };
  }
}
