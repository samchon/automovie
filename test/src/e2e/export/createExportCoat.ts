import { AutoMovieArchetypeDog } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieExportFile,
  IAutoMovieModel,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import { modelExport } from "../../fixtures/e2e-template-sdk/internal/modelExport";
import { sdkCruise } from "../../fixtures/e2e-template-sdk/internal/sdkCruise";
import { sdkFrames } from "../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import { sdkStage } from "../../fixtures/e2e-template-sdk/internal/sdkStage";
import { sdkTrot } from "../../fixtures/e2e-template-sdk/internal/sdkTrot";
import type { IPlayedModel } from "../../internal/export/IPlayedModel";
import { drawnModel } from "../../internal/export/drawnModel";
import { playStaged } from "../../internal/export/playStaged";
import type { IExportPlay } from "./IExportPlay";
import { prepareExportPlay } from "./prepareExportPlay";

const location: IAutoMovieCompilerLocation = {
  file: "createExportCoat.ts",
  line: 28,
  column: 3,
};

/**
 * Trot a dog through one stride, with its opening pose at rest as the control of
 * the bind. Before any file is written, the dog stands on the ground as a dog
 * does.
 */
export function createExportCoat(
  compiler: AutoMovieCompiler,
  recipient: string,
): IExportCoat {
  const dog = AutoMovieArchetypeDog.create(
    { ...AutoMovieArchetypeDog.REFERENCE, id: "dog", location },
    1,
  );
  const { SPEED: speed, STRIDE: stride } = sdkTrot;
  const staging: IAutoMovieStaging = sdkCruise(
    sdkStage(compiler, {
      id: "export-coat",
      location,
      end: sdkFrames.moment("start", STRIDES * stride),
      things: [{ model: dog, at: { x: 0, y: 0, z: 0 } }],
      statements: [
        sdkTrot.steps({ id: "trots", dog: dog.id, location, strides: STRIDES }),
      ],
    }),
    [{ body: dog.id, speed, seconds: STRIDES * stride }],
  );
  const take: sdkPlay.IPlayed = sdkPlay("a dog trots", compiler, staging);
  const played: playStaged.IPlayed = playStaged({
    ...drawnModel(compiler, dog),
    played: take,
    body: dog.id,
    duration: stride,
  });
  const { position: begun } = take.place(dog.id, null, 0);
  const play: IExportPlay = prepareExportPlay("trotting dog", played, recipient, (
    seconds: number,
    { root, parts }: IPlayedModel.IFrame,
  ): number[] => {
    const { x, y, z } = root.translation;
    // Constant speed along +Z at one height is a reference for the way that no package gives.
    const at: IAutoMovieVector3 = take.place(dog.id, null, seconds).position;
    const stray: number = Math.hypot(at.x - begun.x, at.y - begun.y, at.z - begun.z - speed * seconds);
    assert.ok(stray <= staging.tolerance.distance, `The dog strays ${stray} m from its way at ${seconds} s.`);
    checkFeet(take, dog.id, seconds);
    const vertices: number[] = measure({ ...played.model, parts: [...parts!] }, new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), new THREE.Quaternion().copy(root.rotation), new THREE.Vector3(1, 1, 1),
    ));
    for (let i: number = 1; i < vertices.length; i += 3)
      assert.ok(vertices[i]! >= -SUNK, `The dog is ${-vertices[i]!} m under the ground at ${seconds} s.`);
    return vertices;
  });
  assert.deepEqual(
    plantedFeet(take, dog.id),
    ["leftFore", "leftHind", "rightFore", "rightHind"],
    "The trot plants every foot.",
  );
  const opening: IAutoMovieModel = {
    ...played.model,
    parts: [...played.read(0).parts!],
  };
  return {
    play,
    vertices: measure(opening, new THREE.Matrix4()),
    async deliver(
      format: "glb" | "gltf",
    ): Promise<readonly IAutoMovieExportFile[]> {
      return (await deliverExport(modelExport({ model: opening, format, recipient }))).files;
    },
  };
}

/** Longer than the stride shown, so the trot goes on beyond the clip. */
const STRIDES: number = 2;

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

/** Every foot between its touchdown and its lift-off is on the ground. */
function checkFeet(take: sdkPlay.IPlayed, dog: string, second: number): void {
  for (const foot of plantedFeet(take, dog, second)) {
    const { y } = take.place(dog, foot, second).position;
    assert.ok(
      Math.abs(y) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `${foot} stands ${y} m above the ground at ${second} s.`,
    );
  }
}

/** Name the sites of a body that the motion holds on something at a second, or at any one. */
function plantedFeet(
  { motion }: sdkPlay.IPlayed,
  body: string,
  second?: number,
): readonly string[] {
  const number: number = motion.bodies.findIndex(
    ({ id }): boolean => id === body,
  );
  const { rig } = motion.bodies[number]!;
  return [...new Set(motion.relations.flatMap((
    { interval, b },
  ): readonly string[] =>
    b.type === "fixed" && b.body === number && b.site >= 0 && (second === undefined || (interval.start <= second && second <= interval.end))
      ? [rig.rig.sites![b.site]!.id] : []))].sort();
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
      moved =
        Math.max(moved, position.distanceTo(rest.fromBufferAttribute(source, i)));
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
