import { io } from "@tensorflow/tfjs-core";

import type { IPhotoDetectorFailure } from "../../../photo/runtime/structures/IPhotoDetectorFailure";
import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoEngineFile } from "../../../photo/runtime/structures/IPhotoEngineFile";
import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoEngineRequest } from "../../../photo/runtime/structures/IPhotoEngineRequest";
import type { IPhotoEngineSession } from "../../../photo/runtime/structures/IPhotoEngineSession";
import { preparePhotoModelArtifacts } from "../photo-model/preparePhotoModelArtifacts";
import type { ITensorDetector } from "./ITensorDetector";
import { startTensorBackend } from "./startTensorBackend";

/**
 * Describe an engine that builds a TensorFlow.js package's detector from
 * verified graphs.
 *
 * The package receives loaders holding the graphs in memory, so none of its
 * default addresses is ever fetched. Each graph is found by its role.
 *
 * @param roles The graphs the package needs.
 * @param build Build the detector from the graphs by role and the options.
 * @returns The engine.
 */
export function createTensorEngine<Role extends string>(
  roles: readonly Role[],
  build: (
    graphs: Readonly<Record<Role, io.IOHandler>>,
    options: Readonly<Record<string, unknown>>,
  ) => Promise<ITensorDetector>,
): IPhotoEngine {
  return {
    async open(
      request: IPhotoEngineRequest,
      signal: AbortSignal,
    ): Promise<IPhotoDetectorResult<IPhotoEngineSession>> {
      const refused: IPhotoDetectorFailure | null = await startTensorBackend(
        request.backend,
      );
      if (refused !== null) return refused;

      const graphs: Partial<Record<Role, io.IOHandler>> = {};
      try {
        for (const role of roles) {
          const files: IPhotoEngineFile[] | undefined = request.files[role];
          if (files === undefined)
            throw new Error(`The ${role} graph is absent`);
          graphs[role] = io.fromMemory(await preparePhotoModelArtifacts(files));
        }
      } catch (error: unknown) {
        return {
          success: false,
          reason: "model",
          message: error instanceof Error ? error.message : "A graph could not be read",
        };
      }

      signal.throwIfAborted();
      const detector: ITensorDetector = await build(
        graphs as Record<Role, io.IOHandler>,
        request.options,
      );
      return {
        success: true,
        value: {
          async detect(
            image: ImageData,
          ): Promise<IPhotoDetectorResult<IPhotoEngineInstance[]>> {
            const stopped: IPhotoDetectorFailure | null =
              await startTensorBackend(request.backend);
            if (stopped !== null) return stopped;
            return { success: true, value: await detector.detect(image) };
          },
          close: (): void => detector.dispose(),
        },
      };
    },
  };
}
