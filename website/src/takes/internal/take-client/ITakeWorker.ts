import type { ITakeRequest } from "../../structures/ITakeRequest";

/** The page's handle on one take worker. */
export interface ITakeWorker {
  /** Send the worker a request. */
  postMessage(request: ITakeRequest): void;

  /** Stop the worker. */
  terminate(): void;
}
