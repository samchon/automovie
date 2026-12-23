import type { IPhotoEngineFile } from "../../../photo/runtime/structures/IPhotoEngineFile";
import type { IPhotoModelFile } from "./IPhotoModelFile";
import type { IPhotoModelGraph } from "./IPhotoModelGraph";
import { resolvePhotoModelUrl } from "./resolvePhotoModelUrl";
import { verifyPhotoModelFile } from "./verifyPhotoModelFile";

/**
 * Fetch and verify the files of one graph.
 *
 * Every file comes from the page's origin with redirects refused, so an
 * engine receives bytes and never an address of another host. A missing file
 * or a length or digest mismatch fails the whole graph.
 *
 * @param graph The pinned graph.
 * @param models The models root on the page's origin.
 * @param base The page URL.
 * @param signal Cancels pending downloads.
 * @returns The verified files in the order of `graph.files`.
 * @throws {Error} When a file is missing, off-origin or differs from its pin.
 */
export function readPhotoModelFiles(
  graph: IPhotoModelGraph,
  models: string,
  base: string,
  signal?: AbortSignal,
): Promise<IPhotoEngineFile[]> {
  async function read(file: IPhotoModelFile): Promise<IPhotoEngineFile> {
    const path: string = `${graph.folder}/${file.name}`;
    const url: URL | null = resolvePhotoModelUrl(models, path, base);
    if (url === null)
      throw new Error(`The model file ${path} is off the page's origin`);
    const response: Response = await fetch(url, { redirect: "error", signal });
    if (!response.ok)
      throw new Error(`The model file ${path} answered ${response.status}`);
    const bytes: ArrayBuffer = await response.arrayBuffer();
    if (!(await verifyPhotoModelFile(file, bytes)))
      throw new Error(`The model file ${path} differs from its pin`);
    return { name: file.name, bytes };
  }
  return Promise.all(graph.files.map(read));
}
