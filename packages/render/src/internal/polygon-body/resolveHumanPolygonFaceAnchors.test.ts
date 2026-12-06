import { AutoMovieEngineHumanoidSurfaceRegions } from "@automovie/engine";
import type { IAutoMovieHumanBindBone, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/AutoMovieRenderHumanCartoon";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveHumanPolygonFaceAnchors } from "./resolveHumanPolygonFaceAnchors";

function bone(name: string, position: [number, number, number]): [string, IAutoMovieHumanBindBone] {
  return [name, { bone: name, parent: null, position, radius: 0.02, tip: null }];
}

/** A 0.2 m cube head centred at (0, 1.7, 0). */
function head(): [THREE.BufferGeometry, THREE.Box3] {
  const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2).translate(0, 1.7, 0);
  return [geometry, new THREE.Box3(new THREE.Vector3(-0.1, 1.6, -0.1), new THREE.Vector3(0.1, 1.8, 0.1))];
}

/** Where a ray from the cube's centre leaves it: the nearest face by half-extent over each component. */
function exit(site: "nose" | "mouth"): [number, number] {
  const d: IAutoMovieVector3 | undefined = AutoMovieEngineHumanoidSurfaceRegions.TABLE[site]?.direction;
  assert.ok(d !== undefined);
  const direction: THREE.Vector3 = new THREE.Vector3(d.z, d.y, d.x).normalize();
  const t: number = Math.min(...direction.toArray().filter((value: number): boolean => value !== 0).map((value: number): number => 0.1 / Math.abs(value)));
  const point: THREE.Vector3 = new THREE.Vector3(0, 1.7, 0).addScaledVector(direction, t);
  return [point.y, point.z];
}

describe("resolveHumanPolygonFaceAnchors", (): void => {
  test("anchors the eyes at their bind offsets from the head and the nose and mouth on the drawn front", (): void => {
    const bones: Map<string, IAutoMovieHumanBindBone> = new Map([bone("head", [0, 1.6, 0]), bone("leftEye", [0.08, 1.68, 0.03]), bone("rightEye", [0.08, 1.68, -0.03])]);
    const anchors: AutoMovieRenderHumanCartoon.IHeadAnchors | undefined = resolveHumanPolygonFaceAnchors(bones, ...head());
    assert.ok(anchors !== undefined);
    assert.deepEqual([anchors.leftEye, anchors.rightEye], [[1.68 - 1.6, 0.03], [1.68 - 1.6, -0.03]]);
    const sites: ("nose" | "mouth")[] = ["nose", "mouth"];
    for (const site of sites) {
      const [y, z] = exit(site);
      assert.ok(Math.abs(anchors[site][0] - y) < 1e-6 && Math.abs(anchors[site][1] - z) < 1e-6, site);
    }
  });

  test("returns undefined without both eye joints", (): void => {
    assert.equal(resolveHumanPolygonFaceAnchors(new Map([bone("head", [0, 1.6, 0]), bone("leftEye", [0.08, 1.68, 0.03])]), ...head()), undefined);
  });
});
