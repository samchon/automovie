import type { IAutoMovieExportFile } from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Damage one importer-visible property of either container while keeping
 * the file set valid glTF with the same names and binary layout.
 */
export function damageExportFiles(
  files: readonly IAutoMovieExportFile[],
  target: "bind" | "images" | "pointer" | "tangent" | "weights",
): IAutoMovieExportFile[] {
  const main: IAutoMovieExportFile = files[0]!;
  const glb: boolean = main.name === "scene.glb";
  assert.ok(glb || main.name === "scene.gltf");
  let text: Uint8Array = main.bytes;
  let binary: Uint8Array<ArrayBuffer> | undefined = files.find(
    (entry: IAutoMovieExportFile): boolean => entry.name === "scene.bin",
  )?.bytes.slice();
  if (glb) {
    const view: DataView = new DataView(
      main.bytes.buffer,
      main.bytes.byteOffset,
      main.bytes.byteLength,
    );
    assert.equal(view.getUint32(0, true), 0x46546c67);
    assert.equal(view.getUint32(8, true), main.bytes.byteLength);
    const length: number = view.getUint32(12, true);
    assert.equal(view.getUint32(16, true), 0x4e4f534a);
    text = main.bytes.subarray(20, 20 + length);
    if (20 + length < main.bytes.byteLength) {
      assert.equal(view.getUint32(24 + length, true), 0x004e4942);
      binary =
        main.bytes.slice(28 + length, 28 + length + view.getUint32(20 + length, true));
    }
  }
  const json: IDocument = JSON.parse(new TextDecoder().decode(text));
  if (target === "images") {
    const material: Record<string, unknown> = json.materials[0]!.pbrMetallicRoughness;
    assert.ok(material.baseColorTexture && material.metallicRoughnessTexture);
    delete material.baseColorTexture;
    delete material.metallicRoughnessTexture;
  } else if (target === "pointer") {
    // Trade the scalar intensity streams of the directional and point
    // lights. Both addresses stay valid, so only the owner is wrong.
    const prefix: string = "/extensions/KHR_lights_punctual/lights/";
    const types: string[] = json.extensions.KHR_lights_punctual.lights.map(
      (light: { type: string }): string => light.type,
    );
    const traded: { pointer: string }[] = json.animations[0]!.channels
      .map((
        channel: IDocument["animations"][number]["channels"][number],
      ): { pointer: string } =>
        channel.target.extensions.KHR_animation_pointer)
      .filter(({ pointer }: { pointer: string }): boolean => {
        const [index, property] = pointer.startsWith(prefix) ? pointer.slice(prefix.length).split("/") : [];
        return property === "intensity" && ["directional", "point"].includes(types[Number(index)]!);
      });
    assert.equal(traded.length, 2);
    [
      traded[0]!.pointer,
      traded[1]!.pointer,
    ] = [traded[1]!.pointer, traded[0]!.pointer];
  } else {
    assert.ok(binary);
    damageAccessor(json, binary, target);
    if (target === "weights") {
      const attributes: Record<string, number> = json.meshes[0]!.primitives[0]!.attributes;
      assert.ok(
        attributes.JOINTS_1 !== undefined && attributes.WEIGHTS_1 !== undefined,
      );
      delete attributes.JOINTS_1;
      delete attributes.WEIGHTS_1;
    }
  }
  // Keep the original document bytes when only buffer lanes change.
  const document: Uint8Array = target === "images" || target === "pointer" || target === "weights"
    ? new TextEncoder().encode(JSON.stringify(json))
    : text;
  const result: IAutoMovieExportFile[] = files.map(
    (file: IAutoMovieExportFile): IAutoMovieExportFile =>
      file === main
        ? {
            ...file,
            bytes: glb ? packGlb(document, binary) : Uint8Array.from(document),
          }
        : file.name === "scene.bin"
          ? { ...file, bytes: binary! }
          : file,
  );
  assert.notDeepEqual(result, files);
  return result;
}

interface IDocument {
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[];
  animations: { channels: { target: { extensions: { KHR_animation_pointer: { pointer: string } } } }[] }[];
  bufferViews: { byteOffset?: number; byteStride?: number }[];
  extensions: { KHR_lights_punctual: { lights: { type: string }[] } };
  materials: { pbrMetallicRoughness: Record<string, unknown> }[];
  meshes: { primitives: { attributes: Record<string, number> }[] }[];
  skins: { inverseBindMatrices: number }[];
}

/** Change actual float lanes; dropping a bank alone would also break its unit sum. */
function damageAccessor(
  json: IDocument,
  bytes: Uint8Array<ArrayBuffer>,
  target: "bind" | "tangent" | "weights",
): void {
  const index: number = target === "bind"
    ? json.skins[0]!.inverseBindMatrices
    : json.meshes[0]!.primitives[0]!.attributes[target === "weights" ? "WEIGHTS_0" : "TANGENT"]!;
  const accessor: IDocument["accessors"][number] = json.accessors[index]!;
  assert.equal(accessor.componentType, 5126);
  assert.equal(accessor.type, target === "bind" ? "MAT4" : "VEC4");
  const view: IDocument["bufferViews"][number] = json.bufferViews[accessor.bufferView]!;
  const stride: number = view.byteStride ?? (target === "bind" ? 64 : 16);
  const offset: number = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const data: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  for (let i: number = 0; i < accessor.count; ++i) {
    if (target === "weights") {
      // Keep the four surviving weights normalized.
      for (let slot: number = 0; slot < 4; ++slot) {
        const address: number = offset + i * stride + slot * 4;
        assert.equal(data.getFloat32(address, true), 1 / 16);
        data.setFloat32(address, 1 / 4, true);
      }
      continue;
    }
    const lane: number = offset + i * stride + (target === "bind" ? 48 : 12);
    const value: number = data.getFloat32(lane, true);
    if (target === "tangent") assert.equal(value, -1);
    data.setFloat32(lane, target === "bind" ? value + 1 : -value, true);
  }
}

function packGlb(
  document: Uint8Array,
  binary: Uint8Array | undefined,
): Uint8Array<ArrayBuffer> {
  const padded: number = Math.ceil(document.byteLength / 4) * 4;
  const total: number = 20 + padded + (binary ? 8 + binary.byteLength : 0);
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(total);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, padded, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.set(document, 20);
  bytes.fill(0x20, 20 + document.byteLength, 20 + padded);
  if (binary) {
    view.setUint32(20 + padded, binary.byteLength, true);
    view.setUint32(24 + padded, 0x004e4942, true);
    bytes.set(binary, 28 + padded);
  }
  return bytes;
}
