import { io } from "@tensorflow/tfjs-core";

import type { IPhotoModelFile } from "./IPhotoModelFile";
import type { IPhotoModelGraph } from "./IPhotoModelGraph";
import { preparePhotoModelArtifacts } from "./preparePhotoModelArtifacts";
import { resolvePhotoModelUrl } from "./resolvePhotoModelUrl";
import { verifyPhotoModelFile } from "./verifyPhotoModelFile";

/**
 * Fetch, verify and hold one graph model in memory.
 *
 * Every file comes from the page's origin with redirects refused, so the
 * detectors never reach TF Hub or another host. A missing file, a length or
 * digest mismatch or a foreign manifest fails the whole graph.
 *
 * @param graph The pinned graph.
 * @param models The models root on the page's origin.
 * @param base The page URL.
 * @param signal Cancels pending downloads.
 * @returns A loader handing TF.js the verified artifacts.
 * @throws {Error} When a file is missing, off-origin or differs from its pin.
 */
export async function loadPhotoModelGraph(
  graph: IPhotoModelGraph,
  models: string,
  base: string,
  signal?: AbortSignal,
): Promise<io.IOHandler> {
  async function read(file: IPhotoModelFile): Promise<ArrayBuffer> {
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
    return bytes;
  }
  const [topology, ...shards]: ArrayBuffer[] = await Promise.all(
    [graph.topology, ...graph.shards].map(read),
  );
  return io.fromMemory(
    await preparePhotoModelArtifacts(graph, topology!, shards),
  );
}
