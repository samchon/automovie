/** Decode the exact gzip file served by the static site in browsers and CI. */
export async function readGzipJson(bytes: ArrayBuffer): Promise<unknown> {
  const stream = new Blob([bytes]).stream().pipeThrough(
    new DecompressionStream("gzip"),
  );
  return new Response(stream).json();
}
