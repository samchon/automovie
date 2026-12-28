const LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/**
 * Encode a flow as a Middlebury `.flo` file, as RAFT's
 * `core/utils/frame_utils.py` `writeFlow` writes one (RAFT commit
 * 2888e15a51fa41140771d3f498ed8023cff098d1): the float32 tag `202021.25`, the
 * int32 width and height, then the interleaved float32 pairs in raster order,
 * all little-endian.
 *
 * @reference [RAFT](https://github.com/princeton-vl/RAFT): the writing of the file
 * @param flow Float pairs, `x` right and `y` down, from the top-left.
 */
export function encodeFlowFile(
  flow: Float32Array,
  width: number,
  height: number,
): Uint8Array {
  if (flow.length !== width * height * 2)
    throw new Error(
      `A ${width}x${height} flow holds ${width * height * 2} values, not ${flow.length}`,
    );
  const bytes: Uint8Array = new Uint8Array(12 + flow.length * 4);
  const view: DataView = new DataView(bytes.buffer);
  view.setFloat32(0, 202021.25, true);
  view.setInt32(4, width, true);
  view.setInt32(8, height, true);
  if (LITTLE_ENDIAN)
    bytes.set(
      new Uint8Array(flow.buffer, flow.byteOffset, flow.byteLength),
      12,
    );
  else
    for (let i: number = 0; i < flow.length; ++i)
      view.setFloat32(12 + i * 4, flow[i]!, true);
  return bytes;
}
