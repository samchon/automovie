import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import fs from "node:fs";
import path from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";

import { bakedFile } from "../src/stage/bakedFile";

/** Feed the encoder's exact byte range to gzip without copying it into a Blob. */
export function compressedBake(value: unknown): Readable {
  const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value);
  return createGzip().end(bytes);
}

/**
 * Write a value where `next build` finds it and a browser fetches it.
 *
 * @returns The size of the file, KiB.
 */
export async function bake<T>(folder: string, id: string, value: T): Promise<number> {
  const file: string = path.join(process.cwd(), "public", bakedFile.path(folder, id));
  const compressed = compressedBake(value);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const output = fs.createWriteStream(file);
  await pipeline(compressed, output);
  return Math.round(output.bytesWritten / 1024);
}
