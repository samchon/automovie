import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieFigureBone, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { resolveHumanPolygonFaceAnchors } from "./resolveHumanPolygonFaceAnchors";

/** A creature whose eyes and head have names of its own. */
const ROLES: Parameters<typeof resolveHumanPolygonFaceAnchors>[1] = {
  head: "skull", eyes: { left: "a", right: "b" },
  sites: { nose: { x: 0, y: -0.15, z: 1 }, mouth: { x: 0, y: -0.4, z: 1 } },
};

function bone(name: string, position: [number, number, number]): [string, IAutoMovieFigureBone] {
  return [name, { bone: name, parent: null, position, radius: 0.02, tip: null }];
}

/** A 0.2 m cube head centred at (0, 1.7, 0). */
function head(): [THREE.BufferGeometry, THREE.Box3] {
  const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2).translate(0, 1.7, 0);
  return [geometry, new THREE.Box3(new THREE.Vector3(-0.1, 1.6, -0.1), new THREE.Vector3(0.1, 1.8, 0.1))];
}

/** Where a ray from the cube's centre leaves it: the nearest face by half-extent over each component. */
function exit(site: "nose" | "mouth"): [number, number] {
  const d: IAutoMovieVector3 = ROLES.sites[site];
  const direction: THREE.Vector3 = new THREE.Vector3(d.x, d.y, d.z).normalize();
  const t: number = Math.min(...direction.toArray().filter((value: number): boolean => value !== 0).map((value: number): number => 0.1 / Math.abs(value)));
  const point: THREE.Vector3 = new THREE.Vector3(0, 1.7, 0).addScaledVector(direction, t);
  return [point.x, point.y];
}

describe("resolveHumanPolygonFaceAnchors", (): void => {
  test("anchors the eyes at their bind offsets from the head and the nose and mouth on the drawn front", (): void => {
    const bones: Map<string, IAutoMovieFigureBone> = new Map([bone("skull", [0, 1.6, 0]), bone("a", [0.03, 1.68, 0.08]), bone("b", [-0.03, 1.68, 0.08])]);
    const anchors: AutoMovieRenderHumanCartoon.IHeadAnchors | undefined = resolveHumanPolygonFaceAnchors(bones, ROLES, ...head());
    assert.ok(anchors !== undefined);
    assert.deepEqual([anchors.leftEye, anchors.rightEye], [[0.03, 1.68 - 1.6], [-0.03, 1.68 - 1.6]]);
    const sites: ("nose" | "mouth")[] = ["nose", "mouth"];
    for (const site of sites) {
      const [x, y] = exit(site);
      assert.ok(Math.abs(anchors[site][0] - x) < 1e-6 && Math.abs(anchors[site][1] - y) < 1e-6, site);
    }
  });

  test("returns undefined without both eye joints", (): void => {
    assert.equal(resolveHumanPolygonFaceAnchors(new Map([bone("skull", [0, 1.6, 0]), bone("a", [0.03, 1.68, 0.08])]), ROLES, ...head()), undefined);
  });
});
