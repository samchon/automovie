import type * as THREE from "three";

/**
 * Three r187 binds one vertex array per geometry and program before drawing.
 * This quad owns its geometry. Both fragment programs use the same position,
 * UV and index buffers. Observe them before the renderer resets the binding.
 */
export function observeFilmQuad(
  gl: WebGL2RenderingContext,
  geometry: THREE.BufferGeometry,
  errors: string[],
  report?: (line: string) => void,
): { draw(): void; retired(): void } {
  const arrays: Set<WebGLVertexArrayObject> = new Set();
  // Count active storage once across the two passes. Inactive attributes,
  // driver bookkeeping and textures are outside this measurement.
  const buffers: Map<WebGLBuffer, number> = new Map();
  // WebGLAttributes.createBuffer calls onUpload after bufferData, while
  // the buffer is still bound. Observe every upload on this fresh geometry,
  // including unused attributes that never appear in an active VAO.
  const uploads: WebGLBuffer[] = [];
  let uploadBytes = 0;
  function observe(attribute: THREE.BufferAttribute | THREE.InterleavedBuffer, binding: number): void {
    const previous = attribute.onUploadCallback;
    attribute.onUpload(() => {
      const buffer: WebGLBuffer | null = gl.getParameter(binding);
      if (buffer === null) errors.push("unbound isolated film quad upload");
      else uploads.push(buffer);
      uploadBytes += attribute.array.byteLength;
      previous.call(attribute);
    });
  }
  if (geometry.index !== null) observe(geometry.index, gl.ELEMENT_ARRAY_BUFFER_BINDING);
  for (const attribute of Object.values(geometry.attributes))
    observe("data" in attribute ? attribute.data : attribute, gl.ARRAY_BUFFER_BINDING);
  const expected = {
    index: 6 * Uint16Array.BYTES_PER_ELEMENT,
    position: 4 * 3 * Float32Array.BYTES_PER_ELEMENT,
    uv: 4 * 2 * Float32Array.BYTES_PER_ELEMENT,
  };
  function record(buffer: WebGLBuffer | null, name: keyof typeof expected): void {
    if (buffer === null || !gl.isBuffer(buffer)) {
      errors.push("missing isolated film quad " + name + " buffer");
      return;
    }
    let bytes: number | undefined = buffers.get(buffer);
    if (bytes === undefined) {
      // ELEMENT_ARRAY_BUFFER belongs to the active VAO. Leave it bound.
      if (name === "index")
        bytes = gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER, gl.BUFFER_SIZE);
      else {
        const prior: WebGLBuffer | null = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
        try {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          bytes = gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE);
        } finally {
          gl.bindBuffer(gl.ARRAY_BUFFER, prior);
        }
      }
      buffers.set(buffer, bytes ?? 0);
    }
    if (bytes !== expected[name])
      errors.push("unexpected isolated film quad " + name + " storage " + bytes);
  }
  return {
    draw(): void {
      const array: WebGLVertexArrayObject | null = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
      if (array === null || !gl.isVertexArray(array))
        errors.push("missing isolated film quad vertex array");
      else arrays.add(array);
      record(gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING), "index");
      const program: WebGLProgram | null = gl.getParameter(gl.CURRENT_PROGRAM);
      if (program === null) {
        errors.push("missing isolated film quad program");
        return;
      }
      for (const name of ["position", "uv"] as const) {
        const slot: number = gl.getAttribLocation(program, name);
        if (slot < 0 || !gl.getVertexAttrib(slot, gl.VERTEX_ATTRIB_ARRAY_ENABLED))
          errors.push("inactive isolated film quad attribute " + name);
        else record(gl.getVertexAttrib(slot, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING), name);
      }
    },
    retired(): void {
      const liveArrays: number = [...arrays].filter((array) => gl.isVertexArray(array)).length;
      const liveBuffers: number = [...buffers.keys()].filter((buffer) => gl.isBuffer(buffer)).length;
      const activeBufferBytes: number = [...buffers.values()].reduce((sum, n) => sum + n, 0);
      report?.("isolated quad " + JSON.stringify({
        arrays: arrays.size, buffers: buffers.size, activeBufferBytes, liveArrays, liveBuffers,
        uploads: uploads.length, uploadBytes,
      }));
      if (uploads.length !== buffers.size || new Set(uploads).size !== buffers.size ||
          uploads.some((buffer) => !buffers.has(buffer)) || uploadBytes !== activeBufferBytes)
        errors.push("isolated film quad uploaded redundant or inactive storage");
      if (arrays.size !== 2 || liveArrays !== 0)
        errors.push("isolated film quad vertex array allocation or retirement mismatch");
      if (buffers.size !== 3 || liveBuffers !== 0)
        errors.push("isolated film quad buffer allocation or retirement mismatch");
    },
  };
}
