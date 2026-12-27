import fs from "node:fs";
import path from "node:path";

import { bakedFile } from "../src/stage/bakedFile";

/**
 * Write a value where `next build` finds it and a browser fetches it.
 *
 * @returns The size of the file, KiB.
 */
export async function bake<T>(folder: string, id: string, value: T): Promise<number> {
  const file: string = path.join(process.cwd(), "public", bakedFile.path(folder, id));
  const bytes: Uint8Array = await bakedFile.write(value);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
  return Math.round(bytes.length / 1024);
}
