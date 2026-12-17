import { AutoMovieExport } from "@automovie/exchange";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieExportSelection,
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Bind each synthetic rig to the same generation for browser, CLI and native delivery. */
export function createRigSubject(
  format: "glb" | "gltf",
  kind: "part" | "skeleton" | "eight" | "turn" | "expression",
): IRigSubject {
  const rest: IAutoMovieTransform = {
    translation: { x: 2, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2],
    uvs: null,
    normals: null,
    skin: null,
  };
  const model: IAutoMovieModel = {
    id: "prop",
    name: null,
    origin: "generated",
    asset: null,
    body: null,
    skeleton: null,
    materials: [],
    parts: [
      {
        id: "surface",
        name: null,
        attachedBone: null,
        material: null,
        transform: null,
        geometry: { type: "mesh", mesh },
      },
    ],
  };
  if (kind === "expression") {
    mesh.positions = [0, 0, 0, 0.75, 0, 0, 0, 1, 0];
    mesh.targets =
      [{ name: "lift", indices: [1], positions: [0.25, 0, 0], normals: null }];
  }
  const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  const boneIndices: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0];
  const pivot: IAutoMovieTransform = {
    ...rest,
    translation: { x: 2, y: 1, z: 0 },
  };
  if (kind === "part") {
    mesh.partSkin =
      { joints: ["base", "slider"], binds: [rest, pivot], weights, boneIndices };
    for (const [id, transform] of [["base", rest], ["slider", pivot]] as const)
      model.parts.push({
        id, name: null, attachedBone: null, material: null, transform,
        geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
      });
  } else if (kind === "eight") {
    const joints: AutoMovieHumanoidBone[] = [
      "hips",
      "spine",
      "chest",
      "neck",
      "head",
      "leftEye",
      "rightEye",
      "jaw",
    ];
    model.skeleton = {
      id: "rig",
      bones: joints.map((
        bone: AutoMovieHumanoidBone,
        index: number,
      ): IAutoMovieBone => ({
        bone, parent: index === 0 ? null : "hips", constraint: null,
        rest: index === 0 ? rest : { ...rest, translation: { x: 0, y: index, z: 0 } },
      })),
    };
    mesh.skin = {
      joints, influences: 8,
      boneIndices: [0, 1, 2].flatMap((): number[] => [0, 1, 2, 3, 4, 5, 6, 7]),
      weights: [0, 1, 2].flatMap((): number[] => [1, 1, 1, 1, 9, 1, 1, 1].map((
        n: number,
      ): number => n / 16)),
    };
  } else {
    mesh.skin = { joints: ["hips", "spine"], weights, boneIndices };
    model.skeleton = { id: "rig", bones: [
      { bone: "hips", parent: null, rest, constraint: null },
      { bone: "spine", parent: "hips", rest: { ...rest, translation: { x: 0, y: kind === "expression" ? 0.75 : 1, z: 0 } }, constraint: null },
    ] };
  }
  const source: string[] = [
    "scene",
    "stage",
    "placement",
    "actor",
    ...(kind === "part" ? ["part", "slider"] : ["joint", kind === "eight" ? "head" : "spine"]),
  ];
  const clip: IAutoMovieExportSource.IClip = kind === "eight" ? {
    id: "slide", duration: 1,
    channels: [{ source, path: "translation", interpolation: "LINEAR", times: [0, 1] }],
    sample(second: number): number[][] {
      return [[second, 4, 0]];
    },
  } : {
    id: "slide", duration: 1, channels: [
      { source, path: "translation", interpolation: "LINEAR", times: [0, 1] },
      { source, path: "rotation", interpolation: "LINEAR", times: [0, 1] },
      ...(kind === "expression" ? [{
        source: ["scene", "stage", "placement", "actor", "part", "surface"],
        path: "weights", interpolation: "LINEAR", times: [0, 1],
      } as const] : []),
    ],
    sample(second: number): number[][] {
      const half: number = (kind === "turn" ? Math.PI / 2 - 0.0001 : Math.PI / 4) * second;
      return [
        [(kind === "part" ? 2 : 0) + second, 1, 0],
        [0, 0, Math.sin(half), Math.cos(half)],
        ...(kind === "expression" ? [[(1 - second) / 4]] : []),
      ];
    },
  };
  return {
    exportRequest: {
      type: "selection",
      scene: "stage",
      revision: "rig-v1",
      placements: [{ id: "actor", parts: ["surface"] }],
      evaluation: { type: "clips", clips: [{ id: "slide", start: 0, end: 1 }] },
      target: {
        format,
        recipient: "Blender 5.2.6 and Godot 4.8",
        extensions: [],
        influences: kind === "eight" ? 8 : 4,
      },
      required: kind === "expression"
        ? ["geometry", "skin", "influences", "animation", "morph"]
        : ["geometry", "skin", "influences", "animation"],
      allow: kind === "eight"
        ? []
        : [{ feature: "animation", loss: "approximated", source: null }],
      budgets: kind === "eight"
        ? []
        : [
            {
              feature: "animation",
              metric: "angle-rad",
              maximum: 1 / 8388608,
              coverage: "sampled",
            },
          ],
      limits: { captureBytes: 4096, outputBytes: 65536, samples: 4 },
    },
    exportSource: {
      acquire(): IAutoMovieExportSource.IGeneration {
        const generation: IAutoMovieExportSource.IGeneration = {
          revision: "rig-v1",
          basis: "right-handed-y-up",
          metersPerUnit: 1,
          captureBytes: 0,
          models: [model],
          clips: [clip],
          production: null,
          resources: [],
          outcomes: [],
          scenes: [
            {
              id: "stage",
              name: null,
              cameras: [],
              lights: [],
              nodes: [
                {
                  id: "actor",
                  model: "prop",
                  transform: { ...rest, translation: { x: 0, y: 0, z: 0 } },
                  pose: null,
                  motion: null,
                },
              ],
            },
          ],
          release(): void {},
        };
        if (kind !== "expression") return generation;
        const edit: ReturnType<typeof AutoMovieExport.captureShape> = AutoMovieExport.captureShape(
          {
            revision: generation.revision,
            model,
            parts: [{ id: "surface", vertices: null }],
            weights: Float64Array.of(0.75),
            captureBytes: 4096,
            frame: {
              positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
              normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
              restTransforms: {
                spine: { ...rest, translation: { x: 0, y: 1, z: 0 } },
              },
              morphDeltas: [
                {
                  name: "lift",
                  indices: Uint32Array.of(1),
                  positions: Float32Array.of(0.5, 0, 0),
                  normals: null,
                },
              ],
            },
          },
        );
        if (!edit.success) throw new Error(JSON.stringify(edit));
        return {
          ...generation,
          models: [edit.value.model],
          captureBytes: edit.value.captureBytes,
          morphWeights: (): Float64Array => edit.value.weights,
        };
      },
    },
  };
}

interface IRigSubject {
  exportRequest: IAutoMovieExportSelection;
  exportSource: IAutoMovieExportSource;
}
