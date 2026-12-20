import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePhysicalProfile, IAutoMoviePhysicalSegment } from "@automovie/interface";
import * as THREE from "three";

import { createHumanPolygonFixture } from "../test/human/createHumanPolygonFixture";

import { readCollisionJointedBody } from "../collision-inspection/readCollisionJointedBody";
import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { declareHumanPolygonBody } from "./declareHumanPolygonBody";

function segment(bone: string): IAutoMoviePhysicalSegment {
  return {
    bone,
    neutral: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    mass: 1,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 1, y: 1, z: 1 },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
    shapes: [],
  };
}

const profile: IAutoMoviePhysicalProfile = {
  id: "body",
  mass: 3,
  centerOfMass: { x: 0, y: 0, z: 0 },
  segments: [segment("hips"), segment("chest"), segment("head")],
  joints: [],
  collisionExclusions: [{ a: "hips", b: "chest", reason: "overlapping solids" }],
  materials: [],
  provenance: "unit fixture",
};

describe("declareHumanPolygonBody", (): void => {
  test("declares every part, excluding the pairs the profile excludes, with the humanoid skin give", (): void => {
    const root: THREE.Group = new THREE.Group();
    const parts: Map<string, THREE.Mesh> = new Map(["hips", "chest", "head", "tail"].map((name: string): [string, THREE.Mesh] => [name, new THREE.Mesh()]));
    root.add(...parts.values());
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    const rings: ReturnType<typeof compiler.model.rings> = compiler.model.rings(createHumanPolygonFixture().bones);
    assert.ok(rings.success);
    const contacts = compiler.model.polygonContacts(profile, [...parts.keys()]);
    assert.ok(contacts.success);
    assert.throws(() => declareHumanPolygonBody(root, new Map(), contacts.value), /Missing polygon contact part/);
    assert.equal(readCollisionJointedBody(root), undefined);
    declareHumanPolygonBody(root, parts, contacts.value);
    const body: AutoMovieRenderCollisionSource.IJointedBody | undefined = readCollisionJointedBody(root);
    assert.ok(body !== undefined);
    assert.deepEqual(body.parts, [...parts.values()]);
    // Only the declared pair; a part on no profile segment takes part in no exclusion.
    assert.deepEqual(body.exclusions, [[parts.get("hips"), parts.get("chest")]]);
    assert.equal(body.give, rings.value.give);
  });
});
