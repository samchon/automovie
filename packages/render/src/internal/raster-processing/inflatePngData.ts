import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";

/**
 * Inflate the joined IDAT chunks of a PNG file as one zlib stream, using the
 * injected host `inflate` when supplied and standard web
 * `DecompressionStream("deflate")` otherwise.
 */
export async function inflatePngData(
  parts: readonly Uint8Array[],
  host?: Pick<IAutoMovieRenderRasterHost, "inflate">,
): Promise<Uint8Array> {
  let source: Uint8Array = parts[0]!;
  if (parts.length !== 1) {
    source = new Uint8Array(
      parts.reduce(
        (sum: number, part: Uint8Array): number => sum + part.length,
        0,
      ),
    );
    let offset: number = 0;
    for (const part of parts) {
      source.set(part, offset);
      offset += part.length;
    }
  }
  try {
    return host?.inflate !== undefined
      ? await host.inflate(source)
      : new Uint8Array(
          await new Response(
            new Blob([source.slice()])
              .stream()
              .pipeThrough(new DecompressionStream("deflate")),
          ).arrayBuffer(),
        );
  } catch (error) {
    throw new Error(
      `The PNG's image data does not inflate: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}
