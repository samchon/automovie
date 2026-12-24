import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieRigJoint, IAutoMovieRigLink } from "@automovie/interface";
import * as THREE from "three";

import { createHumanPolygonFixture } from "../test/human/createHumanPolygonFixture";

import { readCollisionJointedBody } from "../collision-inspection/readCollisionJointedBody";
import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { declareHumanPolygonBody } from "./declareHumanPolygonBody";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const link = (id: string): IAutoMovieRigLink => ({
  id, mass: null,
  solids: [{ id: `${id}/${id}.0`, kind: "sphere", material: "skin", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } }],
});
const joint = (parent: string, child: string, y: number): IAutoMovieRigJoint => ({
  id: child, parent, child, frame: { position: { x: 0, y, z: 0 }, rotation: STILL }, motion: { type: "axes", axes: [] },
});

/** The chest hangs on the head and lies in the hips, which no joint links to it. */
const profile: AutoMovieHumanModel.IPolygonContactProfile = {
  links: [link("hips"), link("head"), link("chest")],
  joints: [joint("hips", "head", 1), joint("head", "chest", -0.9)],
};

describe("declareHumanPolygonBody", (): void => {
  test("declares every part, excluding the pairs the profile excludes, with the humanoid skin give", (): void => {
    const root: THREE.Group = new THREE.Group();
    const parts: Map<string, THREE.Mesh> = new Map(["hips", "chest", "head", "tail"].map((name: string): [string, THREE.Mesh] => [name, Object.assign(new THREE.Mesh(), { name })]));
    root.add(...parts.values());
    const rings: ReturnType<typeof AutoMovieHumanModel.rings> = AutoMovieHumanModel.rings(createHumanPolygonFixture().bones);
    assert.ok(rings.success);
    const contacts = AutoMovieHumanModel.polygonContacts(profile, [...parts.keys()]);
    assert.ok(contacts.success);
    assert.throws(() => declareHumanPolygonBody(root, new Map(), contacts.value), /Missing polygon contact part/);
    assert.equal(readCollisionJointedBody(root), undefined);
    declareHumanPolygonBody(root, parts, contacts.value);
    const body: AutoMovieRenderCollisionSource.IJointedBody | undefined = readCollisionJointedBody(root);
    assert.ok(body !== undefined);
    assert.deepEqual(body.parts, [...parts.values()]);
    // The two joints and the pair that overlaps. A part on no link takes part in no exclusion.
    assert.deepEqual(body.exclusions.map((pair) => pair.map(({ name }) => name).sort().join("/")).sort(), ["chest/head", "chest/hips", "head/hips"]);
    assert.equal(body.give, rings.value.give);
  });
});
