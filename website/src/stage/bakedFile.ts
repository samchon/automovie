import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import { SITE_BASE } from "../SITE_BASE";

/** A file that the build writes and the browser draws: plain content, compressed. */
export namespace bakedFile {
  /** Where the site serves a file, from its root. */
  export function path(folder: string, id: string): string {
    return `/baked/${folder}/${id}.bin`;
  }

  /** The bytes of a value. */
  export async function write<T>(value: T): Promise<Uint8Array> {
    const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value);
    return pass(new Blob([new Uint8Array(bytes)]).stream(), new CompressionStream("gzip"));
  }

  /** The value that `write` turned into these bytes. */
  export async function read<T>(file: Blob, signal?: AbortSignal): Promise<T> {
    const bytes = await pass(file.stream(), new DecompressionStream("gzip"), signal);
    signal?.throwIfAborted();
    return AutoMovieGeometryPlainContentOperations.decodePlainContent(bytes) as T;
  }

  /** Fetch a file from the site and read it. */
  export async function load<T>(folder: string, id: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(SITE_BASE + path(folder, id), signal ? { signal } : undefined);
    if (!response.ok) throw new Error(`The site answered ${response.status} for ${id}.`);
    return read<T>(await response.blob(), signal);
  }

  /** Run a stream through a codec and gather what comes out. */
  async function pass(
    stream: ReadableStream<Uint8Array<ArrayBuffer>>,
    codec: CompressionStream | DecompressionStream,
    signal?: AbortSignal,
  ): Promise<Uint8Array> {
    return new Uint8Array(await new Response(stream.pipeThrough(codec, signal ? { signal } : undefined)).arrayBuffer());
  }
}
