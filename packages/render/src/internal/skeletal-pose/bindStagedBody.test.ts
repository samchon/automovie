import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import type { IAutoMovieLight, IAutoMovieMaterial, IAutoMovieModelOutput, IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieRigJoint, IAutoMovieStagedSamplePresent, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { FittedSunShadow } from "../environment-lighting/FittedSunShadow";
import { buildLight } from "../environment-lighting/buildLight";
import { keepShadows } from "../environment-lighting/keepShadows";
import { stageOne } from "../test/render/stageOne";
import { bindStagedBody } from "./bindStagedBody";
import { prepareSkinInvalidation } from "./prepareSkinInvalidation";

/** Half of the square root of 2: both numbers of a quarter turn. */
const Q: number = Math.SQRT1_2;

function declare(rig: Pick<IAutoMovieRig, "joints" | "channels" | "couplings"> & { readonly links: readonly string[] }): IAutoMovieRig {
  return {
    type: "rig", id: "crane", ...rig,
    links: rig.links.map((id) => ({ id, mass: null, solids: [] })),
  };
}

function admit(rig: Parameters<typeof declare>[0]): IAutoMovieResolvedRig {
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: declare(rig) });
  assert.ok(admitted.success);
  return admitted.value;
}

/** Hang a link on another one by one turn about x. */
function hinge(child: string, parent: string, y: number, rest: number = 0): IAutoMovieRigJoint {
  return { id: child, parent, child, frame: at(0, y, 0),
    motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest }] } };
}

/** The quaternion of a turn about x. */
function bent(degrees: number): [number, number, number, number] {
  const half: number = degrees * Math.PI / 360;
  return [AutoMovieGeometryMath.sin(half), 0, 0, AutoMovieGeometryMath.cos(half)];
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
        { rig: crane(size), joints: [{ id: "jib", parts: ["arm"] }, { id: "trolley", parts: ["cart"] }] });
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
      { rig: crane(1), joints: [{ id: "jib", parts: ["arm"] }] });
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
    mesh.userData.automovieMorphTargetDrivers = [{ name: "mixed", weight: { factors: [
      { coordinate: { of: "gauge" }, curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 2 }] } },
      { coordinate: { of: "jaw" }, curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] } },
    ] } }];
    object.add(mesh);
    const bones: ReadonlyMap<string, THREE.Object3D> = new Map();
    const plain: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones, parts: new Map() }, { rig });
    assert.deepEqual(plain.silent, ["7"]);
    plain.write(sample([0, 0, 0, 0, 0, 0, 1], [0.3, 0.4, 0.5, 1]));
    // 2 x 0.5 x 0.4 = 0.4 for the mixture. The channel "gauge" has a target of its exact name, so "Gauge" gets nothing.
    for (const [i, value] of [0.7, 0.5, 0, 0, 0.4].entries())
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

  test("levels and pours what a vessel holds by the free fall of each motion, and names one that is unknown or none", (): void => {
    const object: THREE.Group = new THREE.Group();
    const room: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    const jet: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    // The spout points along x of the world, two metres up.
    jet.position.set(0, 2, 0);
    jet.rotation.z = -Math.PI / 2;
    object.add(room, jet);
    const rig = { links: ["vat"], joints: [], channels: ["level", "flow"].map((id) => ({ id, unit: "share", range: null, rest: 0 }) as const) };
    const motion = stageOne(rig, [0, 1].map(() => ({ times: [0, 1], coefficients: [0, 0, 0, 0] })));
    const binding: ReturnType<typeof bindStagedBody> = bindStagedBody({ object, bones: new Map(), parts: new Map([["room", room], ["jet", jet]]),
      outputs: [
        { channel: "level", factor: 1, to: { type: "fill", part: "room", share: 0 } },
        { channel: "flow", factor: 1, to: { type: "stream", part: "jet", speed: 1, falls: 0.5 } },
      ] }, { rig: motion.bodies[0]!.rig });
    const pose: IAutoMovieStagedSamplePresent = sample([0, 0, 0, 0, 0, 0, 1], [0.5, 1e-4]);
    const under = (gravity?: IAutoMovieVector3) => binding.prepare({
      motion: gravity ? { ...motion, gravity } : motion, body: 0, interval: motion.interval, read: () => pose,
    });
    const [earth, moon, side, none] = [
      under({ x: 0, y: -9.80665, z: 0 }), under({ x: 0, y: -1.62, z: 0 }), under({ x: -3, y: 0, z: 0 }), under({ x: 0, y: 0, z: 0 }),
    ];
    assert.deepEqual(readDrawFaults(object).map(({ code, category }) => [code, category]), [["free-fall", "warning"]]);
    assert.match(readDrawFaults(object)[0]!.message, /nothing falls/);
    // Each motion keeps its own fall, in whatever order they play.
    for (const [player, reach] of [[moon, 1.62], [earth, 9.80665], [moon, 1.62]] as const) {
      player.write(pose, 0);
      const water: THREE.Box3 = new THREE.Box3().setFromObject(room, true);
      assert.ok(Math.abs(water.max.y) < 1e-6 && Math.abs(water.max.x - 0.5) < 1e-6);
      // It falls half a metre, and is thrown as far as that lasts, give or take its radius of 6 mm.
      const thrown: THREE.Box3 = new THREE.Box3().setFromObject(jet, true);
      assert.ok(Math.abs(thrown.min.y - 1.5) < 0.006 && Math.abs(thrown.max.x - Math.sqrt(1 / reach)) < 0.006, `${reach}: ${thrown.max.x}`);
    }
    side.write(pose, 0);
    const water: THREE.Box3 = new THREE.Box3().setFromObject(room, true);
    assert.ok(Math.abs(water.max.x) < 1e-6 && Math.abs(water.max.y - 0.5) < 1e-6);
    none.write(pose, 0);
    assert.equal(jet.geometry.attributes.position!.count, 0);
    assert.ok(Math.abs(new THREE.Box3().setFromObject(room, true).max.y) < 1e-6);

    under().write(pose, 0);
    assert.match(readDrawFaults(object)[0]!.message, /standard gravity/);
    assert.ok(Math.abs(new THREE.Box3().setFromObject(jet, true).max.x - Math.sqrt(1 / 9.80665)) < 0.006);
    under({ x: 0, y: -1.62, z: 0 });
    assert.deepEqual(readDrawFaults(object), []);
  });

  test("moves a link that the model alone has by its own rig, and names a channel that it lacks", (): void => {
    const object: THREE.Group = new THREE.Group();
    const [head, eye, lid]: readonly THREE.Bone[] = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()];
    object.add(head!.add(eye!, lid!));
    eye!.position.set(0, 0.1, 0);
    lid!.position.set(0, 0.1, 0);
    const share = (id: string) => ({ id, unit: "share", range: null, rest: 0 }) as const;
    const drawn: IAutoMovieRig = declare({ links: ["head", "eye", "lid"], joints: [hinge("eye", "head", 0.1), hinge("lid", "head", 0.1)],
      channels: [share("blink")],
      couplings: [{ type: "sum", id: "lid", range: { least: 0, most: 0 }, terms: [
        { coordinate: { of: "lid", axis: "flexion" }, factor: 1 },
        { coordinate: { of: "eye", axis: "flexion" }, factor: -0.5 },
        { coordinate: { of: "blink" }, factor: -40 },
      ] }] });
    const binding: ReturnType<typeof bindStagedBody> = bindStagedBody({
      object, rig: { rig: drawn, root: at(0, 0, 0) }, parts: new Map(),
      bones: new Map<string, THREE.Object3D>([["head", head!], ["eye", eye!], ["lid", lid!]]),
    }, { rig: admit({ links: ["head", "eye"], joints: [hinge("eye", "head", 0.1)], channels: [share("cough"), share("blink")] }) });
    assert.deepEqual([binding.bare, binding.silent], [[], ["cough"]]);
    // Half of the 20 degrees of the eye and half of the 40 of the channel.
    for (const [turned, blink, asked] of [[0, 0, 0], [20, 0.5, 30], [0, 1, 40]] as const) {
      binding.write(sample([3, 0, 0, 0, 0, 0, 1, 3, 0.1, 0, ...bent(turned)], [turned, 1, blink]));
      near(eye!, [3, 0.1, 0], bent(turned), 1e-9);
      near(lid!, [3, 0.1, 0], bent(asked), 1e-9);
    }
  });

  test("lays a model that rests in another pose than its body on it by the angles of both", (): void => {
    const object: THREE.Group = new THREE.Group();
    const [chest, arm, watch]: readonly THREE.Object3D[] = [new THREE.Bone(), new THREE.Bone(), new THREE.Group()];
    object.add(chest!.add(arm!.add(watch!)));
    arm!.position.set(0, 1, 0);
    arm!.quaternion.fromArray(bent(30));
    watch!.position.set(0, 0.5, 0);
    const links: readonly string[] = ["chest", "arm"];
    const { write }: ReturnType<typeof bindStagedBody> = bindStagedBody({
      object, rig: { rig: declare({ links, joints: [hinge("arm", "chest", 1, 30)] }), root: at(0, 0, 0) }, parts: new Map(),
      bones: new Map([["chest", chest!], ["arm", arm!]]),
    }, { rig: admit({ links, joints: [hinge("arm", "chest", 1)] }) });
    for (const angle of [30, 0, -60]) {
      write(sample([0, 0, 0, 0, 0, 0, 1, 0, 1, 0, ...bent(angle)], [angle]));
      near(arm!, [0, 1, 0], bent(angle), 1e-9);
      const [turn] = [angle * Math.PI / 180];
      near(watch!, [0, 1 + 0.5 * AutoMovieGeometryMath.cos(turn!), 0.5 * AutoMovieGeometryMath.sin(turn!)], bent(angle), 1e-9);
    }
    // A link that came off is drawn where the sample has it.
    write(sample([0, 0, 0, 0, 0, 0, 1, 4, 0, 2, ...bent(90)], [0]));
    near(arm!, [4, 0, 2], bent(90), 1e-9);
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
      type: "rig", id: "flail",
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
    object.updateMatrixWorld(true);
    const { min, max }: THREE.Box3 = new THREE.Box3().setFromObject(rope!, true);
    for (const [found, asked] of [[min.y, 0], [max.y, 1], [min.x, 1.99], [max.x, 2.01]] as const)
      assert.ok(Math.abs(found - asked) <= 1e-3, `${found} against ${asked}`);
    assert.ok(rope instanceof THREE.Mesh && rope.material instanceof THREE.Material);
    assert.deepEqual(readDrawFaults(rope), []);
    assert.deepEqual(readDrawFaults(rope.material).map(({ code, message }) => [code, message]), [
      ["material-missing", 'The loose part "rope", which no part of the model shows, has no material, so it is drawn in the neutral default.'],
    ]);
  });

  test("weighs shared morph targets once across meshes and skips writing unchanged driven outputs", (): void => {
    const object: THREE.Group = new THREE.Group();
    const meshes: THREE.Mesh[] = Array.from({ length: 4 }, (): THREE.Mesh => {
      const geo: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
      const mesh: THREE.Mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial());
      mesh.morphTargetDictionary = { smile: 0, blink: 1 };
      mesh.morphTargetInfluences = [0, 0];
      object.add(mesh);
      return mesh;
    });
    const mat: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ opacity: 1 });
    let opacityWrites: number = 0;
    let storedOpacity: number = 1;
    Object.defineProperty(mat, "opacity", {
      get: (): number => storedOpacity,
      set: (value: number): void => {
        ++opacityWrites;
        storedOpacity = value;
      },
      configurable: true,
    });
    const light: THREE.PointLight = new THREE.PointLight(0xffffff, 10, 5);
    let intensityWrites: number = 0;
    let storedIntensity: number = 10;
    Object.defineProperty(light, "intensity", {
      get: (): number => storedIntensity,
      set: (value: number): void => {
        ++intensityWrites;
        storedIntensity = value;
      },
      configurable: true,
    });
    const rig: IAutoMovieResolvedRig = admit({
      links: ["base"],
      joints: [],
      channels: [
        { id: "smile", unit: "share", range: null, rest: 0 },
        { id: "blink", unit: "share", range: null, rest: 0 },
        { id: "fade", unit: "share", range: null, rest: 0 },
        { id: "glow", unit: "share", range: null, rest: 0 },
      ],
    });
    const stated: IAutoMovieLight = {
      type: "point",
      id: "lamp",
      color: { r: 1, g: 1, b: 1, a: 1, hex: null },
      intensity: 10,
      range: 5,
      transform: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const surface: IAutoMovieMaterial = {
      id: "glass",
      name: null,
      baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null },
      metallic: 0,
      roughness: 0.5,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
    };
    try {
      const binding = bindStagedBody(
        {
          object,
          bones: new Map(),
          parts: new Map(),
          materials: new Map([["glass", { stated: surface, drawn: [mat] }]]),
          lights: [{ link: null, stated, holder: new THREE.Group(), light }],
          outputs: [
            { channel: "fade", factor: -0.5, to: { type: "material", material: "glass", property: "opacity" } },
            { channel: "glow", factor: 1, to: { type: "light", light: "lamp", property: "emission" } },
          ],
        },
        { rig },
      );
      const raw = sample([0, 0, 0, 0, 0, 0, 1], [0.4, 0.8, 0.5, 0.5]);
      let morphChannelReads: number = 0;
      const countedValues = new Proxy(raw.values, {
        get(target, prop, receiver): unknown {
          if (prop === "0" || prop === "1") ++morphChannelReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const same: IAutoMovieStagedSamplePresent = { ...raw, values: countedValues };
      opacityWrites = 0;
      intensityWrites = 0;
      for (let i: number = 0; i < 5; ++i) binding.write(same);
      for (const mesh of meshes) assert.deepEqual(mesh.morphTargetInfluences, [0.4, 0.8]);
      // Four meshes share the same two morph channels: each write reads channels 0 and 1 once (2 reads/write = 10 total, not 4*2*5 = 40).
      assert.equal(morphChannelReads, 10);
      // Written once when values change from rest, not repeated on the 4 identical poses.
      assert.equal(opacityWrites, 1);
      assert.equal(intensityWrites, 1);
      // Positive control: changing both channels writes each once more.
      binding.write(sample([0, 0, 0, 0, 0, 0, 1], [0.6, 0.2, 0.25, 1.5]));
      for (const mesh of meshes) assert.deepEqual(mesh.morphTargetInfluences, [0.6, 0.2]);
      assert.equal(opacityWrites, 2);
      assert.equal(intensityWrites, 2);
    } finally {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }
      mat.dispose();
    }
  });

  test("Share frame preparation across views without losing camera specific effects", (): void => {
    // 1. Lazy prepareMotionRows: a body without pressed materials or staged layers performs
    //    zero motion.samples reads at prepare() time for both N=8 and 2N=16 samples.
    for (const sampleCount of [8, 16]) {
      const object: THREE.Group = new THREE.Group();
      const rig = admit({ links: ["base"], joints: [] });
      const binding = bindStagedBody({ object, bones: new Map(), parts: new Map() }, { rig });
      let sampleReads: number = 0;
      const samplesProxy = new Proxy(
        Array.from({ length: sampleCount }, (_, i: number) => ({ second: i * 0.1 })),
        {
          get(target, prop, receiver): unknown {
            if (typeof prop === "string" && /^\d+$/u.test(prop)) ++sampleReads;
            return Reflect.get(target, prop, receiver);
          },
        },
      );
      const fakeMotion = {
        bodies: [{ id: "base", rig, loose: [] }],
        samples: samplesProxy,
        interval: { start: 0, end: 1 },
      } as unknown as Parameters<typeof binding.prepare>[0]["motion"];
      const player = binding.prepare({
        motion: fakeMotion,
        body: 0,
        interval: { start: 0, end: 1 },
        read: () => sample([0, 0, 0, 0, 0, 0, 1]),
      });
      assert.equal(sampleReads, 0);
      // Pose invalidation closure is prepared once per root object and reused across callers.
      assert.strictEqual(prepareSkinInvalidation(object), prepareSkinInvalidation(object));
      player.write(sample([1, 0, 0, 0, 0, 0, 1]), 0.25);
      assert.equal(object.position.x, 1);
    }

    // 2. Two cameras at one instant share view-independent shadow maps and one world extent pass
    //    while camera-fitted suns update per camera and altered lighting invalidates cleanly on release.
    const scene: THREE.Scene = new THREE.Scene();
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const matA: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const matB: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x0000ff });
    const partA: THREE.Mesh = new THREE.Mesh(boxGeo, matA);
    const mirrored: THREE.Mesh = new THREE.Mesh(boxGeo, matB);
    const distant: THREE.Mesh = new THREE.Mesh(boxGeo, matA);
    mirrored.scale.x = -1;
    mirrored.position.set(2, 0, -4);
    partA.position.set(-2, 0, -4);
    distant.position.set(0, 0, -35);
    partA.castShadow = partA.receiveShadow = true;
    mirrored.castShadow = mirrored.receiveShadow = true;
    distant.castShadow = distant.receiveShadow = true;
    const spot: THREE.SpotLight = new THREE.SpotLight();
    spot.castShadow = true;
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight();
    sun.position.set(4, 6, 2);
    sun.castShadow = true;
    const fitted: FittedSunShadow = new FittedSunShadow();
    sun.shadow = fitted as unknown as THREE.DirectionalLightShadow;
    scene.add(partA, mirrored, distant, spot, sun);
    scene.updateMatrixWorld(true);

    const camA: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 15);
    camA.position.set(0, 1, 4);
    camA.updateMatrixWorld(true);
    const camB: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 80);
    camB.position.set(0, 1, 4);
    camB.updateMatrixWorld(true);

    // Observe the camera and shadow fit at the renderer boundary of each pass.
    function draw(camera: THREE.Camera): number[][] {
      const matrices: number[][] = [];
      const renderer = {
        shadowMap: { enabled: false, type: THREE.PCFShadowMap, needsUpdate: false },
        outputColorSpace: THREE.SRGBColorSpace,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        getCurrentViewport(out: THREE.Vector4): THREE.Vector4 {
          return out.set(0, 0, 512, 512);
        },
        render(world: THREE.Scene, view: THREE.Camera): void {
          assert.equal(world, scene);
          assert.equal(view, camera);
          fitted.updateMatrices(sun, view);
          for (const part of fitted.views()) matrices.push(part.matrix.toArray());
        },
      } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
      AutoMovieRenderScenePass.render(renderer, scene, camera, null, "beauty");
      assert.ok(matrices.length > 0);
      return matrices;
    }
    try {
      const isolatedA = draw(camA);
      const isolatedB = draw(camB);
      assert.notDeepEqual(isolatedA, isolatedB);
      const release = keepShadows(scene);
      try {
        // View-independent spot shadow freezes autoUpdate; fitted sun retains shared extents but updates per camera.
        assert.equal(spot.shadow.autoUpdate, false);
        assert.ok(fitted.held !== null);
        assert.deepEqual(draw(camB), isolatedB);
        assert.deepEqual(draw(camA), isolatedA);
        assert.deepEqual(draw(camB), isolatedB);
        fitted.updateMatrices(sun, camA);
        const viewA = fitted.views().map(({ matrix }) => matrix.toArray());
        fitted.updateMatrices(sun, camB);
        const viewB = fitted.views().map(({ matrix }) => matrix.toArray());
        assert.notDeepEqual(viewA, viewB);
        // Shuffled camera revisit reproduces exact viewA matrices without leakage from camB.
        fitted.updateMatrices(sun, camA);
        assert.deepEqual(fitted.views().map(({ matrix }) => matrix.toArray()), viewA);
      } finally {
        release();
      }
      assert.equal(spot.shadow.autoUpdate, true);
      assert.equal(fitted.held, null);
      sun.position.set(-4, 6, 2);
      scene.updateMatrixWorld(true);
      const changed = draw(camA);
      assert.notDeepEqual(changed, isolatedA);
      const releaseChanged = keepShadows(scene);
      try {
        assert.deepEqual(draw(camA), changed);
      } finally {
        releaseChanged();
      }
    } finally {
      boxGeo.dispose();
      matA.dispose();
      matB.dispose();
    }
  });
});
