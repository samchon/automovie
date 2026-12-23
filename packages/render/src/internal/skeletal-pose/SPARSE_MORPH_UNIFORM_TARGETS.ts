/**
 * Morph targets whose influences travel as uniforms: 256, four in each of 64
 * vectors, a quarter of the 256 vectors every WebGL2 device gives a vertex
 * shader. A region with more targets sends its influences in a texture, which
 * holds any number and costs an upload for every draw.
 */
export const SPARSE_MORPH_UNIFORM_TARGETS: number = 256;
