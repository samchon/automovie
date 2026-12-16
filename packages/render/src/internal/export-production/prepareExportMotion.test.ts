import type {
  IAutoMovieExpressionJoint,
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieKeyframe,
  IAutoMovieMeshMorphTarget,
  IAutoMovieSkinRollHelper,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery";

function rig(): AutoMovieRenderExport.IMotion {
  const object: THREE.Group = new THREE.Group();
  const hips: THREE.Bone = new THREE.Bone();
  const spine: THREE.Bone = new THREE.Bone();
  const face: THREE.Mesh = new THREE.Mesh();
  object.add(hips);
  hips.add(spine);
  spine.add(face);
  hips.position.y = 1;
  spine.position.y = 0.5;
  face.morphTargetDictionary = { jawOpen: 1, browInnerUp: 0 };
  face.morphTargetInfluences = [0, 0];
  function rest(y: number): IAutoMovieTransform {
    return {
      translation: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  function key(time: number): IAutoMovieKeyframe {
    return {
      time, easing: "linear", bezier: null,
      pose: {
        skeleton: "rig", joints: [], root: {
          ...rest(0), translation: { x: 2 * time, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 },
        },
      },
      expression: {
        preset: "neutral", intensity: 1,
        blendshapes: [{ channel: "jawOpen", weight: time }, { channel: "browInnerUp", weight: 0.25 }],
      },
    };
  }
  return {
    source: ["model", "person"], times: [0.25],
    motion: { id: "nod", skeleton: "rig", duration: 1, loop: "none", keyframes: [key(0), key(1)] },
    model: {
      id: "person", origin: "generated", name: null, materials: [], asset: null, body: null,
      skeleton: {
        id: "rig", bones: [
          { bone: "hips", parent: null, rest: rest(1), constraint: null },
          { bone: "spine", parent: "hips", rest: rest(0.5), constraint: null },
        ],
      },
      parts: [{
        id: "face", name: null, attachedBone: "spine", material: null, transform: null,
        geometry: { type: "mesh", mesh: {
          positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
          targets: ["jawOpen", "browInnerUp"].map((name: string): IAutoMovieMeshMorphTarget => ({
            name, positions: [0, 0.125, 0, 0, 0, 0, 0, 0, 0], normals: null,
          })),
        } },
      }],
    },
    target: {
      object, bones: new Map([["hips", hips], ["spine", spine]]), parts: new Map([["face", face]]),
    },
  };
}

function prepare(props: AutoMovieRenderExport.IMotion): IAutoMovieExportSource.IClip {
  const result: ReturnType<typeof AutoMovieRenderExport.prepareMotion> = AutoMovieRenderExport.prepareMotion(props);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

test("folds root travel once into the hips and restores model weight order after a reverse seek", (): void => {
  const props: AutoMovieRenderExport.IMotion = rig();
  // Playback deliberately ignores pose root scale, including at endpoints.
  for (const key of props.motion.keyframes) key.pose.root!.scale = { x: 3, y: 4, z: 5 };
  const clip: IAutoMovieExportSource.IClip = prepare(props);
  assert.deepEqual(props.target.object.quaternion.toArray(), [0, 0, 0, 1]);
  assert.deepEqual(clip.channels?.map((channel: IAutoMovieExportSource.IChannel): string =>
    channel.source.join("/") + "/" + channel.path), [
    "model/person/part/face/weights", "model/person/joint/hips/translation",
    "model/person/joint/hips/rotation", "model/person/joint/spine/rotation",
  ]);
  assert.deepEqual(clip.channels![0]!.times, [0, 0.25, 1]);
  assert.equal(clip.channels![0]!.interpolation, "sampled");
  // The half turn takes the hips' metre offset to -Y. Identical integer
  // quaternions and dyadic key weights make these samples exact.
  const middle: ReturnType<NonNullable<typeof clip.sample>> = clip.sample!(0.5, "at");
  assert.deepEqual(middle, [[0.5, 0.25], [1, -1, 0], [0, 0, 1, 0], [0, 0, 0, 1]]);
  assert.deepEqual(props.target.object.scale.toArray(), [1, 1, 1]);
  assert.deepEqual(clip.sample!(0, "at"), [[0, 0.25], [0, -1, 0], [0, 0, 1, 0], [0, 0, 0, 1]]);
  assert.deepEqual(clip.sample!(0.5, "at"), middle);
});

test("includes expression-driven joints and moves an independent part under the staged placement", (): void => {
  const props: AutoMovieRenderExport.IMotion = rig();
  const bindings: IAutoMovieExpressionJoint[] = [
    { channel: "jawOpen", joint: "spine", flexion: 60, abduction: 0, twist: 0 },
  ];
  props.model.expressionJoints = bindings;
  props.target.expressionJoints = bindings;
  const sign: THREE.Object3D = new THREE.Object3D();
  sign.position.y = 2;
  props.target.object.add(sign);
  props.target.parts = new Map(props.target.parts).set("sign", sign);
  props.model.parts.push({
    id: "sign", name: null, attachedBone: null, material: null,
    transform: {
      translation: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    },
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
  });
  const clip: IAutoMovieExportSource.IClip = prepare({
    ...props, source: ["scene", "stage", "placement", "actor"],
  });
  const frame: ReturnType<NonNullable<typeof clip.sample>> = clip.sample!(0.5, "at");
  assert.ok(!("domain" in frame));
  const index: number = clip.channels!.findIndex((channel: IAutoMovieExportSource.IChannel): boolean =>
    channel.source.at(-1) === "sign" && channel.path === "translation");
  assert.deepEqual(clip.channels![index]!.source, ["scene", "stage", "placement", "actor", "part", "sign"]);
  // Integer half turn and midpoint translation. The part bypasses the spine.
  assert.deepEqual(frame[index], [1, -2, 0]);
  const joint: number = clip.channels!.findIndex((channel: IAutoMovieExportSource.IChannel): boolean =>
    channel.source.at(-1) === "spine" && channel.path === "rotation");
  // The unauthored spine receives half of the sixty-degree motion.
  // Comparing quaternion scalar parts allows either hemisphere and the
  // few roundings in degree conversion and quaternion normalization.
  assert.ok(Math.abs(Math.abs(frame[joint]![3]!) - Math.cos(Math.PI / 12)) <= 16 * Number.EPSILON);
});

test("joins repeated region weights only while they agree and scopes roll helpers to their part", (): void => {
  const props: AutoMovieRenderExport.IMotion = rig();
  const part: typeof props.model.parts[number] = props.model.parts[0]!;
  assert.ok(part.geometry.type === "mesh");
  part.attachedBone = null;
  const helper: IAutoMovieSkinRollHelper = {
    name: "leftUpperArmTwist", source: "spine", parent: "hips", rollAxis: "y", weight: 0.5,
    rest: {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    },
  };
  part.geometry.mesh.skin = {
    joints: [helper.name], rollHelpers: [helper], boneIndices: new Array<number>(12).fill(0),
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  };
  const bone: THREE.Bone = new THREE.Bone();
  props.target.bones.get("hips")!.add(bone);
  props.target.rollHelpers = [{ bone, helper }];
  const face: THREE.Object3D | undefined = props.target.parts.get("face");
  assert.ok(face instanceof THREE.Mesh);
  props.target.object.add(face);
  part.geometry.mesh.targets!.push({
    name: "fold", indices: [1], positions: [0.25, 0, 0], normals: null,
  });
  face.morphTargetDictionary!.fold = 2;
  face.morphTargetInfluences!.push(0.25);
  const other: THREE.Mesh = new THREE.Mesh();
  other.morphTargetDictionary = { fold: 0, jawOpen: 1 };
  other.morphTargetInfluences = [0.25, 0];
  face.add(other);
  const clip: IAutoMovieExportSource.IClip = prepare(props);
  assert.deepEqual(clip.channels![0]!.source, ["model", "person", "part", "face", "joint", helper.name]);
  const frame: ReturnType<NonNullable<typeof clip.sample>> = clip.sample!(0.5, "at");
  assert.ok(!("domain" in frame));
  // All duplicated jaw slots receive the same dyadic midpoint.
  assert.deepEqual(frame[1], [0.5, 0.25, 0.25]);
  other.morphTargetInfluences[0] = 0.5;
  const error: ReturnType<NonNullable<typeof clip.sample>> = clip.sample!(0.5, "at");
  assert.ok("domain" in error);
  assert.equal(error.path, "parts.face");
  assert.equal(error.value, "fold");
});

test("distinguishes a held endpoint from the left limit and a repeated seam", (): void => {
  const held: AutoMovieRenderExport.IMotion = rig();
  held.motion.keyframes[0]!.easing = "step";
  const step: IAutoMovieExportSource.IClip = prepare(held);
  assert.ok(step.channels!.every((channel: IAutoMovieExportSource.IChannel): boolean =>
    channel.interpolation === "STEP"));
  const first: ReturnType<NonNullable<typeof step.sample>> = step.sample!(0, "at");
  const last: ReturnType<NonNullable<typeof step.sample>> = step.sample!(1, "at");
  assert.notDeepEqual(first, last);
  assert.deepEqual(step.sample!(1, "before"), first);
  const cycling: AutoMovieRenderExport.IMotion = rig();
  cycling.motion.loop = "repeat";
  const repeat: IAutoMovieExportSource.IClip = prepare(cycling);
  assert.deepEqual(repeat.sample!(1, "before"), last);
  assert.deepEqual(repeat.sample!(1, "at"), first);
  assert.deepEqual(repeat.sample!(1, "after"), first);
});

test("refuses a mismatched target and malformed knots without starting playback", (): void => {
  const props: AutoMovieRenderExport.IMotion = rig();
  props.motion.keyframes[1]!.time = 0;
  props.target.bones.get("spine")!.removeFromParent();
  props.target.parts.get("face")!.removeFromParent();
  const result: ReturnType<typeof AutoMovieRenderExport.prepareMotion> = AutoMovieRenderExport.prepareMotion({
    ...props, source: ["model", "wrong"], times: [Infinity],
    target: { ...props.target, parts: new Map(), afterAutoMovieFrame(): never { throw new Error("frame"); } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e: IAutoMovieExportError): string => e.path), [
    "source", "target", "motion.keyframes[1].time", "times", "parts.face", "bones",
  ]);
});
