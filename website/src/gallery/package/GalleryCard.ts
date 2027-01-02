import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import {
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneResource,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import * as THREE from "three";

import { ViewReach } from "../../stage/ViewReach";
import { lightSubject } from "../../stage/lightSubject";
import { tokenColor } from "../../stage/tokenColor";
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
   * @returns The card, also of a model built with findings, and those findings.
   */
  export function build(subject: string, variant: string): IAutoMovieResult<IGalleryCard, IAutoMovieError, IGalleryCard | null> {
    const prepared = GalleryArchetype.build({
      subject,
      variant,
      seed: null,
      state: {},
      affordances: false,
    });
    let built: GalleryArchetype.IBuilt;
    if (prepared.success) built = prepared.value;
    else if (prepared.value !== null) built = prepared.value;
    else return { ...prepared, value: null };
    // The card draws a fixed pose and never queries the preparation again.
    built.archetype.reader.close?.();
    const model: IAutoMovieRenderModelObject =
      AutoMovieRenderSceneLayout.buildModel(built.archetype);
    const scene: THREE.Scene = new THREE.Scene();
    scene.background = tokenColor(document.documentElement, "--am-viewport");
    lightSubject(scene);

    // The model turns about the middle of its footprint.
    const box: THREE.Box3 = new THREE.Box3().setFromObject(model.object);
    const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
    const pivot: THREE.Group = new THREE.Group();
    model.object.position.sub(new THREE.Vector3(centre.x, 0, centre.z));
    pivot.add(model.object);
    scene.add(pivot);

    // A model without a drawn part still has a size to frame.
    const radius: number = Math.max(1e-3, box.getSize(new THREE.Vector3()).length() / 2);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(30, 4 / 3);
    const away: number = ViewReach.whole(camera, radius);
    ViewReach.fitDepth(camera, radius, away);
    ViewReach.stand(camera, new THREE.Vector3(0, centre.y, 0), viewAngles("three-quarter"), away);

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
