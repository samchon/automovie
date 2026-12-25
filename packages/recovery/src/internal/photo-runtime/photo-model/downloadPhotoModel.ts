/**
 * Download a file for as long as bytes keep arriving.
 *
 * A total time limit would refuse large files on slow connections, so only
 * silence ends the download: `idle` milliseconds without the response or its
 * next bytes. A host with another patience supplies its own loader instead.
 */
export async function downloadPhotoModel(
  url: string,
  init: RequestInit,
  idle: number = 30_000,
): Promise<ArrayBuffer> {
  const controller: AbortController = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  function wait(): void {
    clearTimeout(timer);
    timer = setTimeout((): void => {
      controller.abort(
        new DOMException(
          `${url} sent nothing for ${idle} milliseconds`,
          "TimeoutError",
        ),
      );
    }, idle);
  }
  wait();
  try {
    const response: Response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(
        `Photo model request failed (${response.status}): ${url}`,
      );
    }
    if (response.body === null) return new ArrayBuffer(0);
    const arriving: ReadableStream<Uint8Array> = response.body.pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, output): void {
          wait();
          output.enqueue(chunk);
        },
      }),
    );
    return await new Response(arriving).arrayBuffer();
  } finally {
    clearTimeout(timer);
  }
}
