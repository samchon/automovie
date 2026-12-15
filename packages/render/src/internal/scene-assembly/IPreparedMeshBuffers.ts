/**
 * Typed-array backing for an `IAutoMovieMesh`'s base attributes attached under
 * `PREPARED_MESH_BUFFERS`.
 *
 * Each present field holds a contiguous typed array so static geometry upload
 * and morph-region splitting avoid intermediate `number[]` boxing and extra
 * buffer copies while public `IAutoMovieMesh` fields stay plain arrays.
 */
export interface IPreparedMeshBuffers {
  positions?: Float32Array;
  normals?: Float32Array;
  uvs?: Float32Array;
  colors?: Float32Array;
  reliefWeights?: Float32Array;
  indices?: Uint16Array | Uint32Array;
}
