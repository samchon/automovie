import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieRasterImage,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { decodeImage } from "../material-textures/decodeImage";
import { decodeRasterPng } from "../raster-processing/decodeRasterPng";
import { createModel } from "../test/engine/createModel";

/** Fields consumed directly from the masked fixture's GLB JSON chunk. */
interface IMaterialDocument {
  images: IEmbeddedImage[];
  bufferViews: IImageView[];
  materials: IMaskedSurface[];
  textures: ITexture[];
  samplers: unknown[];
}

interface IEmbeddedImage {
  bufferView: number;
}

interface IImageView {
  byteOffset: number;
  byteLength: number;
}

interface ITexture {
  source: number;
  sampler: number;
}

interface ITextureSlot {
  index: number;
}

interface IOcclusionSlot extends ITextureSlot {
  strength: number;
}

interface IPackedSurface {
  baseColorFactor: number[];
  baseColorTexture: ITextureSlot;
  metallicRoughnessTexture: ITextureSlot;
}

interface IMaskedSurface {
  pbrMetallicRoughness: IPackedSurface;
  alphaMode: string;
  alphaCutoff: number;
  doubleSided: boolean;
  occlusionTexture: IOcclusionSlot;
}

async function prepare(
  model: IAutoMovieModel,
  extensions: string[],
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision: "r", evaluation: { type: "rest" },
      target: { format: "glb", recipient: "Three r187", extensions, influences: 4 },
      required: ["material", "geometry"], allow: [{ feature: "geometry", loss: "approximated", source: null }],
      budgets: [], limits: { captureBytes: 4096, outputBytes: 65536, samples: 1 },
    },
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r", captureBytes: 0, basis: "right-handed-y-up", metersPerUnit: 1,
        models: [model], scenes: [], production: null, resources: [], clips: [], outcomes: [],
        release(): void {},
      }),
    },
  });
  assert.ok(admission.success);
  assert.equal(admission.warnings, undefined);
  return admission.value.prepare();
}

/** Prepare the delivery, release it and answer what it goes on without. */
async function told(model: IAutoMovieModel, extensions: string[]): Promise<readonly unknown[][]> {
  const plan: Awaited<ReturnType<typeof prepare>> = await prepare(model, extensions);
  assert.ok(plan.success, JSON.stringify(plan));
  plan.value.dispose();
  return (plan.warnings ?? []).map(({ kind, path, value }: IAutoMovieExportError): unknown[] => [kind, path, value]);
}

describe("portable surface delivery", (): void => {
  test("names cartoon shading lost from both physical material deliveries", async (): Promise<void> => {
    for (const format of ["gltf", "glb"] as const) {
      const model: IAutoMovieModel = createModel(null);
      const write = () => AutoMovieExport.write(
        AutoMovieExport.model({ model, format, recipient: "Three r187" }),
      );
      const plain = await write();
      assert.ok(plain.success);
      model.materials[0]!.bands = { specular: 0.5, rim: null };
      const painted = await write();
      assert.ok(painted.success);
      assert.deepEqual(painted.value.files, plain.value.files);
      assert.deepEqual(
        painted.value.report.outcomes
          .filter((row) => row.feature === "material" && row.status === "unsupported")
          .map((row) => row.source),
        [["model", model.id, "part", "part-1", "bands"]],
      );
      assert.ok(painted.warnings?.some((warning) =>
        warning.kind === "loss" && warning.path.endsWith('"bands"]'),
      ));
    }
  });

  test("imports an absorbing volume, and names an open boundary, missing reader support and a black channel", async (): Promise<void> => {
    const model: IAutoMovieModel = createModel(null);
    const material: IAutoMovieMaterial = model.materials[0]!;
    material.transmission = 1;
    material.ior = 1.4;
    material.thickness = 0.25;
    material.volumeAttenuation = {
      color: { r: 0.5, g: 0.25, b: 1, a: null, hex: null }, distance: 0.125,
    };
    const names: string[] = ["KHR_materials_transmission", "KHR_materials_ior", "KHR_materials_volume"];
    const part: string[] = ["model", "model-1", "part", "part-1"];
    // Each member that the reader cannot take is a loss of its own.
    assert.deepEqual(await told(model, names.slice(0, 2)), [
      ["loss", JSON.stringify([...part, "thickness"]), "material"],
      ["loss", JSON.stringify([...part, "volumeAttenuation"]), "material"],
    ]);
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare(model, names);
    assert.ok(plan.success);
    assert.equal(plan.warnings, undefined);
    const output: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(output.success);
    const gltf: GLTF = await new GLTFLoader().parseAsync(output.value.files[0]!.bytes.buffer, "");
    const mesh: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isMesh", true);
    assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshPhysicalMaterial);
    const loaded: THREE.MeshPhysicalMaterial = mesh.material;
    assert.equal(loaded.transmission, 1);
    assert.equal(loaded.ior, 1.4);
    assert.equal(loaded.thickness, 0.25);
    // At normal incidence the authored path is two attenuation lengths.
    assert.equal(loaded.attenuationDistance, 0.125);
    assert.equal(loaded.attenuationColor.r ** 2, 0.25);
    assert.equal(loaded.attenuationColor.g ** 2, 0.0625);
    assert.equal(loaded.attenuationColor.b ** 2, 1);
    loaded.dispose();
    mesh.geometry.dispose();
    material.volumeAttenuation.color.r = 0;
    assert.deepEqual(await told(model, names), [["loss", JSON.stringify([...part, "volumeAttenuation"]), "material"]]);
    material.volumeAttenuation.color.r = 0.5;
    model.parts[0]!.geometry = { type: "mesh", mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: null, skin: null,
    } };
    assert.deepEqual(await told(model, names), [["binding", JSON.stringify(part), null]]);
  });

  test("preserves masked pixels, explicit opacity and independent packed channels", async (): Promise<void> => {
    const model: IAutoMovieModel = createModel(null);
    const material: IAutoMovieMaterial = model.materials[0]!;
    const pixels: Uint8Array<ArrayBuffer> = Uint8Array.of(255, 0, 0, 127, 0, 255, 0, 128, 0, 0, 255, 255, 255, 255, 255, 0);
    model.images = [{
      id: "card", mimeType: "image/png",
      data: AutoMovieGeometryPicture.encodeAutoMoviePng({ width: 2, height: 2, channels: 4, pixels }),
    }];
    model.parts[0]!.geometry = { type: "mesh", mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null,
      uvs: [0, 0, 1, 0, 0, 1], indices: null, skin: null,
    } };
    material.baseColorTexture = "card";
    material.opacity = 0.25;
    material.alphaMode = "mask";
    material.alphaCutoff = 0.5;
    material.doubleSided = true;
    const texture: THREE.DataTexture = await decodeImage(model.images[0]!);
    const source: THREE.MeshPhysicalMaterial = buildRenderMaterial(material, (): THREE.DataTexture => texture);
    assert.equal(source.visible, true);
    assert.equal(source.transparent, false);
    assert.equal(source.map?.channel, 0);
    assert.equal(source.opacity, 0.25);
    assert.equal(source.alphaTest, 0.5);
    assert.equal(source.map?.flipY, false);
    material.metallicRoughnessTexture = "card";
    material.occlusionTexture = {
      asset: "card", colorSpace: "linear", texCoord: 0,
      sampler: { wrapS: "mirror", wrapT: "repeat", minFilter: "nearestMipmapLinear", magFilter: "nearest" },
    };
    material.occlusionStrength = 0.75;
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare(model, []);
    assert.ok(plan.success);
    assert.equal(plan.warnings, undefined);
    const written: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(written.success);
    const bytes: Uint8Array = written.value.files[0]!.bytes;
    const jsonLength: number = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
    const gltf: IMaterialDocument = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
    assert.equal(gltf.images.length, 1);
    const view: IImageView = gltf.bufferViews[gltf.images[0]!.bufferView]!;
    const start: number = 28 + jsonLength + view.byteOffset;
    const decoded: IAutoMovieRasterImage = await decodeRasterPng(bytes.subarray(start, start + view.byteLength));
    assert.deepEqual(Array.from(decoded.pixels), Array.from(pixels));
    const surface: IMaskedSurface = gltf.materials[0]!;
    const pbr: IPackedSurface = surface.pbrMetallicRoughness;
    assert.equal(pbr.baseColorFactor[3], source.opacity);
    assert.equal(surface.alphaMode, "MASK");
    assert.equal(surface.alphaCutoff, source.alphaTest);
    assert.equal(surface.doubleSided, true);
    const color: ITexture = gltf.textures[pbr.baseColorTexture.index]!;
    const packed: ITexture = gltf.textures[pbr.metallicRoughnessTexture.index]!;
    assert.equal(color.source, 0);
    assert.equal(color.source, packed.source);
    assert.equal(gltf.textures[surface.occlusionTexture.index]!.source, 0);
    assert.notEqual(color.sampler, packed.sampler);
    assert.equal(surface.occlusionTexture.strength, 0.75);
    assert.deepEqual(gltf.samplers[gltf.textures[surface.occlusionTexture.index]!.sampler], {
      wrapS: 33648, wrapT: 10497, minFilter: 9986, magFilter: 9728,
    });
    source.dispose();
    texture.dispose();
  });
});
