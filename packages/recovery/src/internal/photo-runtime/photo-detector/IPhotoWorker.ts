import type { IPhotoWorkerRequest } from "./IPhotoWorkerRequest";

export interface IPhotoWorker extends EventTarget {
  postMessage(request: IPhotoWorkerRequest): void;
  terminate(): void;
}
