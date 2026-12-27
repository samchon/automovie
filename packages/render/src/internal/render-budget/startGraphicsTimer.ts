/**
 * Time what a context's GPU does until the answer is called. The returned
 * function closes the measured span at once and resolves to its seconds, or to
 * null where the context has no timer, was lost, or was disturbed meanwhile.
 *
 * @reference Khronos Group, "WebGL EXT_disjoint_timer_query_webgl2 Extension"
 */
export function startGraphicsTimer(
  gl: WebGL2RenderingContext,
): () => Promise<number | null> {
  const timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null =
    gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const query: WebGLQuery | null = timer === null ? null : gl.createQuery();
  if (timer === null || query === null)
    return (): Promise<null> => Promise.resolve(null);
  gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
  return async (): Promise<number | null> => {
    gl.endQuery(timer.TIME_ELAPSED_EXT);
    gl.flush();
    // A result appears only after the page has returned to its event loop.
    do {
      const next: Promise<void> = new Promise((resolve): void => {
        setTimeout(resolve, 0);
      });
      await next;
      if (gl.isContextLost()) return null;
    } while (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) !== true);
    const nanoseconds: number = gl.getQueryParameter(
      query,
      gl.QUERY_RESULT,
    ) as number;
    const disturbed: boolean = gl.getParameter(
      timer.GPU_DISJOINT_EXT,
    ) as boolean;
    gl.deleteQuery(query);
    return disturbed ? null : nanoseconds / 1e9;
  };
}
