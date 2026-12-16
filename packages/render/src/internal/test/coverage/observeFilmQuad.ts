/**
 * Three r187 binds one vertex array per geometry and program before drawing.
 * This quad owns its geometry. Both fragment programs use the same position,
 * UV and index buffers. Observe them before the renderer resets the binding.
 */
export function observeFilmQuad(
  gl: WebGL2RenderingContext,
  errors: string[],
  report?: (line: string) => void,
): { draw(): void; retired(): void } {
  const arrays: Set<WebGLVertexArrayObject> = new Set();
  const buffers: Set<WebGLBuffer> = new Set();
  function record(buffer: WebGLBuffer | null, name: string): void {
    if (buffer === null || !gl.isBuffer(buffer))
      errors.push("missing isolated film quad " + name + " buffer");
    else buffers.add(buffer);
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
      for (const name of ["position", "uv"]) {
        const slot: number = gl.getAttribLocation(program, name);
        if (slot < 0 || !gl.getVertexAttrib(slot, gl.VERTEX_ATTRIB_ARRAY_ENABLED))
          errors.push("inactive isolated film quad attribute " + name);
        else record(gl.getVertexAttrib(slot, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING), name);
      }
    },
    retired(): void {
      const liveArrays: number = [...arrays].filter((array) => gl.isVertexArray(array)).length;
      const liveBuffers: number = [...buffers].filter((buffer) => gl.isBuffer(buffer)).length;
      report?.("isolated quad " + JSON.stringify({
        arrays: arrays.size, buffers: buffers.size, liveArrays, liveBuffers,
      }));
      if (arrays.size !== 2 || liveArrays !== 0)
        errors.push("isolated film quad vertex array allocation or retirement mismatch");
      if (buffers.size !== 3 || liveBuffers !== 0)
        errors.push("isolated film quad buffer allocation or retirement mismatch");
    },
  };
}
