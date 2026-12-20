import { AutoMovieGeometryPicture } from "@automovie/geometry";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieModel,
} from "@automovie/interface";
import assert from "node:assert/strict";

/** A two-sided metre-scale square carrying the same image as color and packed data. */
export async function createExportCard(
  format: "gltf" | "glb",
  recipient: string,
  normalMap: boolean = false,
): Promise<readonly IAutoMovieExportFile[]> {
  const model: IAutoMovieModel = {
    id: "card",
    name: null,
    asset: null,
    body: null,
    skeleton: null,
    origin: "generated",
    images: [
      {
        id: "checker",
        mimeType: "image/png",
        data: AutoMovieGeometryPicture.encodeAutoMoviePng({
          width: 2,
          height: 2,
          channels: 4,
          pixels: Uint8Array.of(
            255,
            0,
            0,
            127,
            0,
            255,
            0,
            128,
            0,
            0,
            255,
            255,
            255,
            255,
            255,
            0,
          ),
        }),
      },
    ],
    materials: [
      {
        id: "paint",
        name: null,
        baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
        metallic: 0.5,
        roughness: 0.25,
        emissive: null,
        alphaMode: "mask",
        alphaCutoff: 0.5,
        doubleSided: true,
        opacity: 1,
        metallicRoughnessTexture: "checker",
        baseColorTexture: {
          asset: "checker",
          texCoord: 0,
          colorSpace: "srgb",
          sampler: {
            minFilter: "nearest",
            magFilter: "nearest",
            wrapS: "mirror",
            wrapT: "repeat",
          },
        },
      },
    ],
    parts: [
      {
        id: "surface",
        name: null,
        material: "paint",
        transform: null,
        attachedBone: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
            indices: [0, 1, 2, 0, 2, 3],
            uvs: [0, 1, 1, 1, 1, 0, 0, 0],
            normals: null,
            skin: null,
          },
        },
      },
    ],
  };
  if (normalMap) {
    model.images!.push({
      id: "tilt",
      mimeType: "image/png",
      data: AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 1,
        height: 1,
        channels: 3,
        pixels: Uint8Array.of(128, 192, 240),
      }),
    });
    model.materials[0]!.normalTexture = "tilt";
    model.materials[0]!.normalScale = 0.75;
  }
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
    {
      request: {
        type: "model",
        model: model.id,
        revision: "card-v1",
        evaluation: { type: "rest" },
        target: { format, recipient, extensions: [], influences: 4 },
        required: ["geometry", "material", "texture"],
        allow: [],
        budgets: [],
        limits: { captureBytes: 4096, outputBytes: 65536, samples: 1 },
      },
      source: {
        acquire: (): IAutoMovieExportSource.IGeneration => ({
          revision: "card-v1",
          basis: "right-handed-y-up",
          metersPerUnit: 1,
          captureBytes: 0,
          models: [model],
          clips: [],
          scenes: [],
          production: null,
          resources: [],
          outcomes: [],
          release(): void {},
        }),
      },
    },
  );
  assert.ok(admitted.success);
  const prepared: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(prepared.success);
  const written: ReturnType<typeof prepared.value.write> = prepared.value.write();
  assert.ok(written.success);
  assert.equal(written.value.cleanupError, undefined);
  return written.value.files;
}
