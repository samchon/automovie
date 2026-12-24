import assert from "node:assert/strict";
import type { IAutoMovieLight, IAutoMovieMaterial, IAutoMovieModelOutput, IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagedSamplePresent } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildLight } from "../environment-lighting/buildLight";
import { bindStagedBody } from "./bindStagedBody";

/** Half of the square root of 2: both numbers of a quarter turn. */
const Q: number = Math.SQRT1_2;

function admit(rig: Pick<IAutoMovieRig, "joints" | "channels"> & { readonly links: readonly string[] }): IAutoMovieResolvedRig {
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "crane", location: { file: "rigs.ts", line: 1, column: 1 }, ...rig,
    links: rig.links.map((id) => ({ id, mass: null, solids: [] })),
  } });
  assert.ok(admitted.success);
  return admitted.value;
}

function at(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function sample(frames: readonly number[], values: readonly number[] = []): IAutoMovieStagedSamplePresent {
  return { type: "present", frames: Float64Array.from(frames), values: Float64Array.from(values), velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [] };
}

function near(node: THREE.Object3D, position: readonly number[], rotation: readonly number[], tolerance: number): void {
  node.updateWorldMatrix(true, false);
  const place: readonly number[] = node.getWorldPosition(new THREE.Vector3()).toArray();
  for (const [i, value] of position.entries()) assert.ok(Math.abs(place[i]! - value) <= tolerance, `${node.name}: ${place} against ${position}`);
  // A quaternion and its opposite are one attitude.
  const same: number = Math.abs(node.getWorldQuaternion(new THREE.Quaternion()).dot(new THREE.Quaternion().fromArray(rotation)));
  assert.ok(1 - same <= 1e-12, `${node.name} is turned`);
}

/** A mast, a jib that turns on it and a trolley that slides along the jib. */
function crane(size: number): IAutoMovieResolvedRig {
  return admit({ links: ["mast", "jib", "trolley"], joints: [
    { id: "jib", parent: "mast", child: "jib", frame: at(0, 2 * size, 0),
      motion: { type: "axes", axes: [{ id: "travel", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } },
    { id: "trolley", parent: "jib", child: "trolley", frame: at(size, 0, 0),
      motion: { type: "axes", axes: [{ id: "travel", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] } },
  ] });
}

describe("bindStagedBody", (): void => {
  test("puts every node where its link carries it, through fixed nodes, offsets and an even scale", (): void => {
    for (const size of [1, 10]) {
      const object: THREE.Group = new THREE.Group();
      const tower: THREE.Group = new THREE.Group();
      const jib: THREE.Group = new THREE.Group();
      const rail: THREE.Group = new THREE.Group();
      const trolley: THREE.Group = new THREE.Group();
      object.add(tower.add(jib.add(rail.add(trolley))));
      tower.position.set(0, size, 0);
      tower.scale.setScalar(2);
      jib.position.set(0, 0.5 * size, 0);
      // The rail stands at (0.5, 2, 0) and is turned by a quarter about z. The trolley is drawn a tenth above its link.
      rail.position.set(0.25 * size, 0, 0);
      rail.quaternion.set(0, 0, Q, Q);
      trolley.position.set(0.05 * size, -0.25 * size, 0);
      trolley.quaternion.set(0, 0, -Q, Q);
      near(trolley, [size, 2.1 * size, 0], [0, 0, 0, 1], 1e-12);

      const binding: ReturnType<typeof bindStagedBody> = bindStagedBody(
        { object, bones: new Map(), parts: new Map([["arm", jib], ["cart", trolley]]) },
        { rig: crane(size), joints: [{ id: "jib", parts: ["arm"], axes: [] }, { id: "trolley", parts: ["cart"], axes: [] }] });
      assert.deepEqual(binding.bare, []);
      // The mast stands at x = 3 and is turned by a quarter about y, the jib by a quarter more, and the trolley slid 0.4 along it.
      binding.write(sample([3 * size, 0, 0, 0, Q, 0, Q, 3 * size, 2 * size, 0, 0, 1, 0, 0, 1.6 * size, 2 * size, 0, 0, 1, 0, 0], [90, 0.4 * size]));
      near(tower, [3 * size, size, 0], [0, Q, 0, Q], 1e-6);
      near(jib, [3 * size, 2 * size, 0], [0, 1, 0, 0], 1e-6);
      near(trolley, [1.6 * size, 2.1 * size, 0], [0, 1, 0, 0], 1e-6);
      assert.deepEqual(tower.scale.toArray(), [2, 2, 2]);
    }
  });

  test("moves the object of a skeleton by its root bone, and hides a body that does not exist", (): void => {
    const object: THREE.Group = new THREE.Group();
    const hips: THREE.Bone = new THREE.Bone();
    const spine: THREE.Bone = new THREE.Bone();
    object.add(hips.add(spine));
    hips.position.set(0, 1, 0);
    spine.position.set(0, 0.2, 0);
    spine.matrixAutoUpdate = false;
    const rig: IAutoMovieResolvedRig = admit({ links: ["hips", "spine", "tail"], joints: [
      { id: "spine", parent: "hips", child: "spine", frame: at(0, 0.2, 0),
        motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] } },
      { id: "tail", parent: "hips", child: "tail", frame: at(0, 0, -0.1), motion: { type: "axes", axes: [] } },
    ] });
    const binding: ReturnType<typeof bindStagedBody> = bindStagedBody(
      { object, bones: new Map<string, THREE.Object3D>([["hips", hips], ["spine", spine]]), parts: new Map() }, { rig });
    assert.deepEqual(binding.bare, ["tail"]);
    binding.write(sample([5, 1, 0, 0, 0, 0, 1, 5, 1.2, 0, Q, 0, 0, Q, 5, 1, -0.1, 0, 0, 0, 1], [90]));
    assert.equal(object.visible, true);
    near(object, [5, 0, 0], [0, 0, 0, 1], 1e-9);
    near(hips, [5, 1, 0], [0, 0, 0, 1], 1e-9);
    near(spine, [5, 1.2, 0], [Q, 0, 0, Q], 1e-9);

    binding.write({ type: "absent" });
    assert.equal(object.visible, false);
    near(object, [5, 0, 0], [0, 0, 0, 1], 1e-9);
  });

  test("draws a node that turns below an uneven scale, and names the shear", (): void => {
    const object: THREE.Group = new THREE.Group();
    const stretched: THREE.Group = new THREE.Group();
    const jib: THREE.Group = new THREE.Group();
    stretched.name = "stretched";
    stretched.scale.set(1, 2, 1);
    object.add(stretched.add(jib));
    // It is drawn 1 m high, half a unit of the stretched node.
    jib.position.set(0, 0.5, 0);
    const { write }: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones: new Map(), parts: new Map([["arm", jib]]) },
      { rig: crane(1), joints: [{ id: "jib", parts: ["arm"], axes: [] }] });
    const [fault, ...others] = readDrawFaults(stretched);
    assert.deepEqual([fault?.code, others.length], ["scale-sheared", 0]);
    assert.match(fault!.message, /"stretched" is scaled by 1, 2 and 1/);
    // The mast moves 3 m, and the jib turns by a quarter about y.
    write(sample([3, 0, 0, 0, 0, 0, 1, 3, 2, 0, 0, Q, 0, Q, 3, 2, -1, 0, Q, 0, Q], [90, 0]));
    near(jib, [3, 1, 0], [0, Q, 0, Q], 1e-6);
    assert.ok(Math.abs(jib.position.y - 0.5) <= 1e-9);
  });

  test("gives each target the sum of its channels, a sink every one and a target without any 0", (): void => {
    const rig: IAutoMovieResolvedRig = admit({ links: ["face"], channels: ["Jaw", "jaw", "gauge", "7"].map((id) =>
      ({ id, unit: "share", range: null, rest: 0 })) });
    const object: THREE.Group = new THREE.Group();
    const mesh: THREE.Mesh = new THREE.Mesh();
    // "Jaw" and "jaw" both differ from "JAW" in case alone.
    mesh.morphTargetDictionary = { JAW: 0, gauge: 1, Gauge: 2, still: 3, mixed: 4 };
    mesh.morphTargetInfluences = [9, 9, 9, 9, 9];
    mesh.userData.automovieMorphTargetDrivers = [{ name: "mixed", driver: { factors: [
      { type: "expression", target: "gauge", curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 2 }] } },
      { type: "expression", target: "JAW", curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] } },
    ] } }];
    object.add(mesh);
    const bones: ReadonlyMap<string, THREE.Object3D> = new Map();
    const plain: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones, parts: new Map() }, { rig });
    assert.deepEqual(plain.silent, ["7"]);
    plain.write(sample([0, 0, 0, 0, 0, 0, 1], [0.3, 0.4, 0.5, 1]));
    // 2 x 0.5 x 0.7 = 0.7 for the mixture. The channel "gauge" has a target of its exact name, so "Gauge" gets nothing.
    for (const [i, value] of [0.7, 0.5, 0, 0, 0.7].entries())
      assert.ok(Math.abs(mesh.morphTargetInfluences[i]! - value) <= 1e-12, `target ${i} has ${mesh.morphTargetInfluences[i]}`);

    const heard: [string, number][] = [];
    const sunk: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones, parts: new Map(),
      expressionTargets: [{ setExpressionValue: (id, value): void => { heard.push([id, value]); } }] }, { rig });
    // The sink does not say whether it knows "7", so nobody may take it for shown.
    assert.deepEqual(sunk.silent, ["7"]);
    sunk.write(sample([0, 0, 0, 0, 0, 0, 1], [0.3, 0.4, 0.5, 1]));
    assert.deepEqual(heard, [["Jaw", 0.3], ["jaw", 0.4], ["gauge", 0.5], ["7", 1]]);

    heard.length = 0;
    const named: ReturnType<typeof bindStagedBody> = bindStagedBody({ object: new THREE.Group(), bones, parts: new Map(),
      expressionTargets: [{ names: new Set(["7", "jaw", "smile"]), setExpressionValue: (id, value): void => { heard.push([id, value]); } }] }, { rig });
    assert.deepEqual(named.silent, ["Jaw", "gauge"]);
    named.write(sample([0, 0, 0, 0, 0, 0, 1], [0.3, 0.4, 0.5, 1]));
    assert.deepEqual(heard, [["jaw", 0.4], ["7", 1]]);
  });

  test("adds the channels of an output to its rest, whatever the output is, and names what it cannot move", (): void => {
    const rig: IAutoMovieResolvedRig = admit({ links: ["mast"], channels: ["heat", "flicker", "breath", "smile"].map((id) =>
      ({ id, unit: "share", range: null, rest: 0 })) });
    const object: THREE.Group = new THREE.Group();
    const chest: THREE.Mesh = new THREE.Mesh();
    chest.scale.set(2, 1, 1);
    chest.morphTargetDictionary = { smile: 0, frown: 1 };
    chest.morphTargetInfluences = [9, 9];
    const glass: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial();
    const holder: THREE.Group = new THREE.Group();
    const stated: IAutoMovieLight = { type: "point", id: "bulb", color: { r: 1, g: 1, b: 1, a: 1, hex: null }, intensity: 10, range: 4,
      transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } } };
    const light: THREE.Light = buildLight(stated);
    object.add(chest, holder.add(light));
    const outputs: readonly IAutoMovieModelOutput[] = [
      { channel: "heat", factor: 0.5, to: { type: "light", light: "bulb", property: "emission" } },
      { channel: "flicker", factor: -1, to: { type: "light", light: "bulb", property: "emission" } },
      { channel: "heat", factor: -2, to: { type: "light", light: "bulb", property: "range" } },
      { channel: "heat", factor: -0.5, to: { type: "material", material: "glass", property: "opacity" } },
      { channel: "heat", factor: 3, to: { type: "material", material: "glass", property: "emission" } },
      { channel: "breath", factor: 0.1, to: { type: "scale", part: "chest", axis: "x" } },
      { channel: "smile", factor: 0.5, to: { type: "morph", target: "frown" } },
      { channel: "smile", factor: 1, to: { type: "scale", part: "tail", axis: "y" } },
    ];
    const surface: IAutoMovieMaterial = { id: "glass", name: null, baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null }, metallic: 0, roughness: 0.5,
      emissive: null, opacity: 1, baseColorTexture: null };
    const binding: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones: new Map(), parts: new Map([["chest", chest]]), outputs,
      materials: new Map([["glass", { stated: surface, drawn: [glass] }]]), lights: [{ link: null, stated, holder, light }] }, { rig });
    assert.deepEqual(binding.silent, []);
    const [fault, ...others] = readDrawFaults(object);
    assert.deepEqual([fault?.code, others.length], ["output-unbound", 0]);
    assert.match(fault!.message, /tail/);
    binding.write(sample([0, 0, 0, 0, 0, 0, 1], [1, 0.25, 2, 0.4]));
    // 1 + 0.5 - 0.25 of 10 candela, 4 - 2 m, 1 - 0.5 of the opacity, 1 + 3 of the emission and 1 + 0.2 of a scale of 2.
    // The channel "smile" states its target, so the one of its own name stays at 0.
    for (const [found, asked] of [
      [light.intensity, 12.5], [(light as THREE.PointLight).distance, 2], [glass.opacity, 0.5], [glass.emissiveIntensity, 4], [chest.scale.x, 2.4],
      [chest.morphTargetInfluences[0]!, 0], [chest.morphTargetInfluences[1]!, 0.2],
    ] as const)
      assert.ok(Math.abs(found - asked) <= 1e-12, `${found} against ${asked}`);
    assert.equal(glass.transparent, true);
    binding.write(sample([0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0]));
    assert.deepEqual([light.intensity, glass.opacity, glass.transparent, glass.emissiveIntensity, chest.scale.x], [10, 1, false, 1, 2]);

    // A lamp and a coil that start switched off light up by their channel alone.
    const switched: ReturnType<typeof bindStagedBody> = bindStagedBody({ object: new THREE.Group().add(holder), bones: new Map(), parts: new Map(),
      outputs: [
        { channel: "heat", factor: 0.5, rest: 0, to: { type: "light", light: "bulb", property: "emission" } },
        { channel: "flicker", factor: 1, to: { type: "light", light: "bulb", property: "emission" } },
        { channel: "heat", factor: 2, rest: 0.25, to: { type: "material", material: "glass", property: "emission" } },
      ],
      materials: new Map([["glass", { stated: surface, drawn: [glass] }]]), lights: [{ link: null, stated, holder, light }] }, { rig });
    for (const [heat, flicker, lamp, coil] of [[0, 0, 0, 0.25], [1, 0, 5, 2.25], [1, 0.25, 7.5, 2.25]] as const) {
      switched.write(sample([0, 0, 0, 0, 0, 0, 1], [heat, flicker, 0, 0]));
      assert.deepEqual([light.intensity, glass.emissiveIntensity], [lamp, coil]);
    }
  });

  test("moves a helper that no link carries by its channel and by the bone that it follows", (): void => {
    const object: THREE.Group = new THREE.Group();
    const [head, eye, lid]: readonly THREE.Bone[] = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()];
    object.add(head!.add(eye!, lid!));
    eye!.position.set(0, 0.1, 0);
    lid!.position.set(0, 0.1, 0);
    const still = (y: number) => ({ translation: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
    const rig: IAutoMovieResolvedRig = admit({ links: ["head", "eye"], joints: [
      { id: "eye", parent: "head", child: "eye", frame: at(0, 0.1, 0),
        motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] } },
    ], channels: [{ id: "eyeBlinkLeft", unit: "share", range: null, rest: 0 }] });
    const binding: ReturnType<typeof bindStagedBody> = bindStagedBody({
      object, bones: new Map<string, THREE.Object3D>([["head", head!], ["eye", eye!]]), helpers: new Map([["lid", lid!]]), parts: new Map(),
      expressionJoints: [{ channel: "eyeBlinkLeft", joint: "lid", flexion: 40, abduction: 0, twist: 0 }],
    }, { rig,
      joints: [{ id: "eye", parts: [], axes: [
        { channel: "flexion", direction: { x: 1, y: 0, z: 0 }, unit: "deg", range: null },
        { channel: "abduction", direction: { x: 0, y: 0, z: 1 }, unit: "deg", range: null },
        { channel: "twist", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: null },
      ] }],
      skeleton: { id: "face", bones: [
        { bone: "head", parent: null, rest: still(0), constraint: null },
        { bone: "eye", parent: "head", rest: still(0.1), constraint: null },
      ], helpers: [{ bone: "lid", parent: "head", rest: still(0.1),
        constraint: { flexion: { min: -90, max: 90 }, abduction: null, twist: null },
        follow: { source: "eye", terms: [{ from: "flexion", to: "flexion", positive: 0.5, negative: 0.5 }] } }] },
    });
    assert.deepEqual(binding.silent, []);
    // Half of the 20 degrees of the eye and half of the 40 of the channel.
    for (const [turned, blink, asked] of [[0, 0, 0], [20, 0.5, 30], [0, 1, 40]] as const) {
      const half: number = turned * Math.PI / 360;
      binding.write(sample([0, 0, 0, 0, 0, 0, 1, 0, 0.1, 0, Math.sin(half), 0, 0, Math.cos(half)], [turned, blink]));
      near(lid!, [0, 0.1, 0], [Math.sin(asked * Math.PI / 360), 0, 0, Math.cos(asked * Math.PI / 360)], 1e-9);
    }
  });

  test("lets a light ride its link, from the frame that the link has at rest", (): void => {
    const object: THREE.Group = new THREE.Group();
    const holder: THREE.Group = new THREE.Group();
    const light: THREE.PointLight = new THREE.PointLight();
    light.position.set(0, 0.5, 0);
    object.add(holder.add(light));
    const binding: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones: new Map(), parts: new Map(),
      lights: [{ link: "trolley", stated: {} as IAutoMovieLight, holder, light }] }, { rig: crane(1) });
    // The trolley hangs 1 m along the jib, 2 m above the mast.
    near(light, [1, 2.5, 0], [0, 0, 0, 1], 1e-9);
    assert.deepEqual(binding.bare, ["jib"]);
    binding.write(sample([3, 0, 0, 0, 0, 0, 1, 3, 2, 0, 0, Q, 0, Q, 3, 2, -1, 0, 0, Q, Q], [90, 0]));
    near(light, [2.5, 2, -1], [0, 0, Q, Q], 1e-9);
  });

  test("draws the points of a loose part where the sample puts them in the world", (): void => {
    const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "flail", location: { file: "rigs.ts", line: 1, column: 1 },
      links: [{ id: "handle", mass: null, solids: [] }], joints: [], materials: [{ id: "hemp" }],
      loose: [{ type: "cord", id: "rope", rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0), material: "hemp",
        fixed: [{ link: "handle", points: Uint32Array.of(0) }], closed: false, radius: 0.01, density: 0.1, stretch: null, bend: 0, twist: 0 }],
    } });
    assert.ok(admitted.success);
    const object: THREE.Group = new THREE.Group();
    const binding: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones: new Map(), parts: new Map() }, { rig: admitted.value });
    // The handle stands at x = 2 and is turned by a quarter about z, and the rope hangs straight down from it all the same.
    binding.write({ ...sample([2, 1, 0, 0, 0, Q, Q]), loose: [Float32Array.of(2, 1, 0, 2, 0.5, 0, 2, 0, 0)], cells: [null] });
    const [rope]: THREE.Object3D[] = object.children;
    const { min, max }: THREE.Box3 = new THREE.Box3().setFromObject(rope!, true);
    for (const [found, asked] of [[min.y, 0], [max.y, 1], [min.x, 1.99], [max.x, 2.01]] as const)
      assert.ok(Math.abs(found - asked) <= 1e-3, `${found} against ${asked}`);
    assert.deepEqual(readDrawFaults(rope!).map(({ code }): string => code), ["loose-unpainted"]);
  });
});
