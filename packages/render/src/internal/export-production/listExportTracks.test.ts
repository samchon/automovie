import type {
  IAutoMovieExportError,
  IAutoMovieModel,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { AutoMovieRenderExport } from "../../delivery";
import type { IExportTrack } from "./IExportTrack";
import { listExportTracks } from "./listExportTracks";

type IRig = Pick<AutoMovieRenderExport.IStaged, "model" | "source" | "target">;

function at(y: number): IAutoMovieRigidTransform {
  return { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/** A post with an arm and one surface with two weights, whose drawn slots have another order. */
function rig(): IRig & { readonly face: THREE.Mesh } {
  const object: THREE.Group = new THREE.Group();
  const post: THREE.Bone = new THREE.Bone();
  const arm: THREE.Bone = new THREE.Bone();
  const face: THREE.Mesh = new THREE.Mesh();
  object.add(post);
  post.add(arm);
  arm.add(face);
  post.position.y = 1;
  arm.position.y = 0.5;
  face.morphTargetDictionary = { bulge: 1, dent: 0 };
  face.morphTargetInfluences = [0.25, 0.5];
  const model: IAutoMovieModel = {
    id: "crane", origin: "generated", name: null, materials: [], asset: null, body: null,
    skeleton: null,
    rig: {
      root: at(1),
      rig: {
        type: "rig", id: "crane", location: { file: "rigs.ts", line: 1, column: 1 },
        links: ["post", "arm"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [{ id: "elbow", parent: "post", child: "arm", frame: at(0.5), motion: { type: "axes", axes: [
          { id: "lift", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 },
        ] } }],
      },
    },
    parts: [{
      id: "face", name: null, attachedBone: "arm", material: null, transform: null,
      geometry: { type: "mesh", mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
        targets: ["bulge", "dent"].map((name) => ({ name, positions: [0, 0.125, 0, 0, 0, 0, 0, 0, 0], normals: null })),
      } },
    }],
  };
  return {
    face, model, source: ["model", "crane"],
    target: { object, bones: new Map([["post", post], ["arm", arm]]), parts: new Map([["face", face]]) },
  };
}

function list(props: IRig, slides?: ReadonlySet<string>): readonly IExportTrack[] {
  const errors: IAutoMovieExportError[] = [];
  const tracks: readonly IExportTrack[] = listExportTracks(props, errors, undefined, slides);
  assert.deepEqual(errors, []);
  return tracks;
}

test("folds the place of the model into its root joint and keeps the order of the weights", (): void => {
  const props: IRig = rig();
  props.target.object.position.x = 1;
  props.target.object.quaternion.set(0, 0, 1, 0);
  const tracks: readonly IExportTrack[] = list(props);
  assert.deepEqual(tracks.map(({ source, path }) => `${source.join("/")}/${path}`), [
    "model/crane/part/face/weights", "model/crane/joint/post/translation",
    "model/crane/joint/post/rotation", "model/crane/joint/arm/rotation",
  ]);
  // The half turn takes the offset of the root joint to -Y.
  assert.deepEqual(tracks.map(({ read }) => read()), [[0.5, 0.25], [1, -1, 0], [0, 0, 1, 0], [0, 0, 0, 1]]);
  // A joint that slides has its offset too.
  assert.ok(list(props, new Set(["arm"])).some(({ source, path }) => source.at(-1) === "arm" && path === "translation"));
});

test("joins the weights of split meshes only while they agree", (): void => {
  const props: ReturnType<typeof rig> = rig();
  const other: THREE.Mesh = new THREE.Mesh();
  other.morphTargetDictionary = { bulge: 0 };
  other.morphTargetInfluences = [0.5];
  props.face.add(other);
  const [weights] = list(props);
  assert.deepEqual(weights!.read(), [0.5, 0.25]);
  other.morphTargetInfluences[0] = 0.75;
  const error: ReturnType<IExportTrack["read"]> = weights!.read();
  assert.ok("domain" in error);
  assert.deepEqual([error.path, error.value], ["parts.face", "bulge"]);
});

test("names a part and a link that the drawn model does not have", (): void => {
  const props: IRig = rig();
  props.target.bones.get("arm")!.removeFromParent();
  const errors: IAutoMovieExportError[] = [];
  listExportTracks({ ...props, target: { ...props.target, parts: new Map() } }, errors);
  assert.deepEqual(errors.map(({ path }) => path), ["parts.face", "bones"]);
});
