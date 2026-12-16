import type { IPhotoDetectorResponse } from "./IPhotoDetectorResponse";
import type { IPhotoDetectorWorker } from "./IPhotoDetectorWorker";

/** Where photo detector workers start. */
export interface IPhotoDetectorHost {
  /**
   * Start one worker.
   *
   * @param answer Called with each response.
   * @param fail Called when the worker stops outside an answer.
   * @returns The worker.
   */
  spawn(
    answer: (response: IPhotoDetectorResponse) => void,
    fail: () => void,
  ): IPhotoDetectorWorker;
}
