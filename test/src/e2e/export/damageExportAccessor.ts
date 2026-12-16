import type { IAutoMovieExportFile } from "@automovie/interface";
import assert from "node:assert/strict";

interface IGeometry {
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[];
  bufferViews: { byteOffset?: number; byteStride?: number }[];
  meshes: { primitives: { attributes: Record<string, number> }[] }[];
  skins: { inverseBindMatrices: number }[];
}

/** Damage actual float lanes of an external glTF while preserving its layout. */
export function damageExportAccessor(
  files: readonly IAutoMovieExportFile[],
  target: "bind" | "tangent" | "weights",
): Uint8Array {
  const document: IAutoMovieExportFile | undefined = files.find(
    (entry: IAutoMovieExportFile): boolean => entry.name === "scene.gltf",
  );
  const binary: IAutoMovieExportFile | undefined = files.find(
    (entry: IAutoMovieExportFile): boolean => entry.name === "scene.bin",
  );
  assert.ok(document && binary);
  const json: IGeometry = JSON.parse(new TextDecoder().decode(document.bytes));
  const index: number = target === "bind" ? json.skins[0]!.inverseBindMatrices
    : json.meshes[0]!.primitives[0]!.attributes[target === "weights" ? "WEIGHTS_0" : "TANGENT"]!;
  const accessor: IGeometry["accessors"][number] = json.accessors[index]!;
  assert.equal(accessor.componentType, 5126);
  assert.equal(accessor.type, target === "bind" ? "MAT4" : "VEC4");
  const view: IGeometry["bufferViews"][number] = json.bufferViews[accessor.bufferView]!;
  const stride: number = view.byteStride ?? (target === "bind" ? 64 : 16);
  const offset: number = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const bytes: Uint8Array = new Uint8Array(binary.bytes);
  const data: DataView = new DataView(bytes.buffer);
  for (let i: number = 0; i < accessor.count; ++i) {
    if (target === "weights") {
      // Keep the four surviving weights normalized. Dropping a bank alone
      // would also break the glTF unit sum and confound the receiver check.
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
  assert.notDeepEqual(bytes, binary.bytes);
  return bytes;
}
