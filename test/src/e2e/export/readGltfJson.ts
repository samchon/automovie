/** Read the document of a `.gltf` or `.glb` file. */
export function readGltfJson<T>(bytes: Uint8Array): T {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  // A binary container starts with its magic word. Its first chunk is the document.
  const text: Uint8Array = view.getUint32(0, true) === 0x46546c67
    ? bytes.subarray(20, 20 + view.getUint32(12, true))
    : bytes;
  return JSON.parse(new TextDecoder().decode(text));
}
