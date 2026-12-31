import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoEngineFile } from "../../../photo/runtime/structures/IPhotoEngineFile";
import type { IPhotoEngineSession } from "../../../photo/runtime/structures/IPhotoEngineSession";
import { loadPhotoEngine } from "../photo-engine/loadPhotoEngine";
import type { IPhotoModelGraph } from "../photo-model/IPhotoModelGraph";
import { readPhotoModelFiles } from "../photo-model/readPhotoModelFiles";
import type { IPhotoDetectorLoadRequest } from "./IPhotoDetectorLoadRequest";
import type { IPhotoDetectors } from "./IPhotoDetectors";
import { closePhotoDetectors } from "./closePhotoDetectors";
import { yieldPhotoTask } from "./yieldPhotoTask";

/**
 * Open every detector of a model set on the requested backend.
 *
 * All files are fetched and verified before any engine starts, so a wrong
 * digest never reaches one. The engines then open one after another, because
 * they can share one backend. The first failure closes those already open.
 *
 * @param request The load request.
 * @param packaged The installed engines, by name.
 * @param base The page URL.
 * @param signal Cancels downloads and later engines.
 * @returns The detectors, or why they could not open.
 */
export async function openPhotoDetectors(
  request: IPhotoDetectorLoadRequest,
  packaged: Readonly<Record<string, IPhotoEngine>>,
  base: string,
  signal: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetectors>> {
  let prepared: {
    spec: IPhotoDetectorSpec;
    engine: IPhotoEngine;
    files: Record<string, IPhotoEngineFile[]>;
  }[];
  try {
    prepared = await Promise.all(
      request.set.detectors.map(async (spec: IPhotoDetectorSpec) => ({
        spec,
        engine: await loadPhotoEngine(spec.engine, packaged, request.models, base),
        files: Object.fromEntries(
          await Promise.all(
            Object.entries(spec.graphs).map(
              async (
                [role, graph]: [string, IPhotoModelGraph],
              ): Promise<[string, IPhotoEngineFile[]]> => [
                role,
                await readPhotoModelFiles(graph, request.models, base, signal),
              ],
            ),
          ),
        ),
      })),
    );
  } catch (error: unknown) {
    return {
      success: false,
      reason: "model",
      message: error instanceof Error
        ? error.message
        : "A model file failed to load",
    };
  }

  const detectors: IPhotoDetectors = { backend: request.backend, open: [] };
  for (const { spec, engine, files } of prepared) {
    let result: IPhotoDetectorResult<IPhotoEngineSession>;
    try {
      await yieldPhotoTask(signal);
      result = await engine.open(
        { files, options: spec.options ?? {}, backend: request.backend },
        signal,
      );
    } catch (error: unknown) {
      result = {
        success: false,
        reason: "detector",
        message: error instanceof Error ? error.message : "The engine could not open",
      };
    }
    if (!result.success) {
      closePhotoDetectors(detectors);
      return { ...result, message: `${spec.id}: ${result.message}` };
    }
    detectors.open.push({ spec, session: result.value });
  }
  return { success: true, value: detectors };
}
