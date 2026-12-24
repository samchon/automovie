import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import { AutoMovieMotionLegged, AutoMovieMotionQuadrupedGait } from "@automovie/motions";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieExportFile,
  IAutoMovieModel,
} from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import type { IPlayedModel } from "../../internal/export/IPlayedModel";
import { playEntity } from "../../internal/export/playEntity";
import type { IExportPlay } from "./IExportPlay";
import { prepareExportPlay } from "./prepareExportPlay";

const location: IAutoMovieCompilerLocation = { file: "createExportCoat.ts", line: 28, column: 3 };

/**
 * Trot a dog through one stride, with its opening pose at rest as the control of
 * the bind. Before any file is written, the dog stands on the ground as a dog
 * does.
 */
export function createExportCoat(compiler: AutoMovieCompiler, recipient: string): IExportCoat {
  const dog = AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE, id: "dog", location }, 1);
  const table: AutoMovieMotionQuadrupedGait.ITable = AutoMovieMotionQuadrupedGait.dogTrot({
    reference: 0.55, scaling: "absolute", follow: { fore: 0.3, hind: 0.3 },
    bob: 0, nod: { range: 0, timing: "bob" },
    lift: { fore: 0.04, hind: 0.04 }, fold: { fore: 45, hind: 30 },
  });
  const { trot } = table.gaits;
  assert.ok(trot);
  const { speed, stride } = trot.rows[0]!;
  const played: playEntity.IPlayed = playEntity(compiler, dog, AutoMovieMotionLegged.move({
    table,
    model: { type: "reference", target: dog.type, id: dog.id, location },
    ground: { type: "plane", height: 0 },
    trajectory: {
      start: { x: 0, z: 0, heading: 0 },
      // Longer than the stride shown, so the trot goes on beyond the clip.
      legs: [{ kind: "straight", length: 2 * speed * stride }],
      cruise: speed, startSpeed: speed, endSpeed: speed,
    },
  }), stride);
  const heights: number[] = [];
  const play: IExportPlay = prepareExportPlay("trotting dog", played, recipient, (
    seconds: number,
    { root, parts }: IPlayedModel.IFrame,
  ): number[] => {
    const { x, y, z } = root.translation;
    // Constant speed along +Z is a reference for the way that no package gives.
    assert.ok(Math.hypot(x, z - speed * seconds) <= 1e-6, `The dog strays from its way at ${seconds} s.`);
    heights.push(y);
    assert.ok(checkFeet(played, seconds) > 0, "The gait moves no foot.");
    const vertices: number[] = measure({ ...played.model, parts: [...parts!] }, new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), new THREE.Quaternion().copy(root.rotation), new THREE.Vector3(1, 1, 1),
    ));
    for (let i: number = 1; i < vertices.length; i += 3)
      assert.ok(vertices[i]! >= -SUNK, `The dog is ${-vertices[i]!} m under the ground at ${seconds} s.`);
    return vertices;
  });
  const range: number = Math.max(...heights) - Math.min(...heights);
  assert.ok(range <= trot.bob + 1e-6, `The body rises and falls ${range} m and its gait declares ${trot.bob} m.`);
  const opening: IAutoMovieModel = { ...played.model, parts: [...played.read(0).parts!] };
  return {
    play,
    vertices: measure(opening, new THREE.Matrix4()),
    async deliver(format: "glb" | "gltf"): Promise<readonly IAutoMovieExportFile[]> {
      return (await deliverExport(modelExport({ model: opening, format, recipient }))).files;
    },
  };
}

interface IExportCoat {
  /** One stride of the trot. */
  readonly play: IExportPlay;

  /** Model coordinates of every vertex of the coat in the opening pose. */
  readonly vertices: readonly number[];

  /** Write the opening pose without a clip. */
  deliver(format: "glb" | "gltf"): Promise<readonly IAutoMovieExportFile[]>;
}

/** Metres that a part of the coat may lie under the ground, as hair and a pad give way. */
const SUNK: number = 0.002;

/**
 * Every foot between its touchdown and its lift-off is on the ground.
 *
 * @returns How many feet the gait plants.
 */
function checkFeet({ body }: playEntity.IPlayed, seconds: number): number {
  const time: number = body.start + seconds;
  assert.ok(body.entity);
  let feet: number = 0;
  for (const { id } of body.entity.effectors) {
    const changes = body.instants.flatMap(({ name, time: at }): { readonly on: boolean; readonly at: number }[] => {
      const [, foot, change] = /^(.+)(On|Off)\d+$/u.exec(name) ?? [];
      return foot === id ? [{ on: change === "On", at }] : [];
    });
    if (!changes.length) continue;
    ++feet;
    const last = changes.filter(({ at }): boolean => at <= time).at(-1);
    const next = changes.find(({ at }): boolean => at > time);
    if (last === undefined ? next!.on : !last.on) continue;
    const contact = body.frame("effector", id, time);
    assert.ok(contact, id);
    assert.ok(
      Math.abs(contact.position.y) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `${id} stands ${contact.position.y} m above the ground at ${seconds} s.`,
    );
  }
  return feet;
}

/** Draw the one skin of a posed model and place its vertices. */
function measure(model: IAutoMovieModel, world: THREE.Matrix4): number[] {
  const template: ReturnType<typeof AutoMovieRenderPreparedModel.prepare> = AutoMovieRenderPreparedModel.prepare(
    model,
  );
  const instance: ReturnType<typeof template.instantiate> = template.instantiate();
  try {
    instance.model.object.updateMatrixWorld(true);
    const [coat, ...others] = [...instance.model.parts.values()].filter(
      (object: THREE.Object3D): object is THREE.SkinnedMesh => object instanceof THREE.SkinnedMesh,
    );
    assert.ok(coat && !others.length, "The model has no single skin.");
    const source: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = coat.geometry.getAttribute(
      "position",
    );
    const vertices: number[] = [];
    const position: THREE.Vector3 = new THREE.Vector3();
    const rest: THREE.Vector3 = new THREE.Vector3();
    let moved: number = 0;
    for (let i: number = 0; i < source.count; ++i) {
      coat.getVertexPosition(i, position);
      moved = Math.max(moved, position.distanceTo(rest.fromBufferAttribute(source, i)));
      position.applyMatrix4(coat.matrixWorld).applyMatrix4(world);
      vertices.push(position.x, position.y, position.z);
    }
    assert.ok(moved > 1e-6, "The coat never left its bind pose.");
    return vertices;
  } finally {
    instance.dispose();
    template.dispose(true);
  }
}
