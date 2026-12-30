import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import { SITE_BASE } from "../SITE_BASE";

/** A file that the build writes and the browser draws: plain content, compressed. */
export namespace bakedFile {
  /** Where the site serves a file, from its root. */
  export function path(folder: string, id: string): string {
    return `/baked/${folder}/${id}.bin`;
  }

  /** Decode the compressed plain content published by the build. */
  export async function read<T>(file: Blob | Response, signal?: AbortSignal): Promise<T> {
    const stream = "body" in file ? file.body : file.stream();
    if (!stream) throw new Error("The baked file has no body.");
    const decoded = stream.pipeThrough(new DecompressionStream("gzip"), signal ? { signal } : undefined);
    const bytes = new Uint8Array(await new Response(decoded).arrayBuffer());
    signal?.throwIfAborted();
    return AutoMovieGeometryPlainContentOperations.decodePlainContent(bytes) as T;
  }

  /** Fetch a file from the site and read it. */
  export async function load<T>(folder: string, id: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(SITE_BASE + path(folder, id), signal ? { signal } : undefined);
    if (!response.ok) throw new Error(`The site answered ${response.status} for ${id}.`);
    return read<T>(response, signal);
  }
}
