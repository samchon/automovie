import type { ITakeResponse } from "../../structures/ITakeResponse";
import type { ITakeWorker } from "./ITakeWorker";

/** Where a take client starts its workers. */
export interface ITakeHost {
  /**
   * Start a worker.
   *
   * @param answer Called with each answer the worker posts.
   * @param fail Called when the worker throws outside an answer, with why.
   * @returns The worker.
   */
  spawn(
    answer: (response: ITakeResponse) => void,
    fail: (message: string) => void,
  ): ITakeWorker;

  /** The most workers that may run at once. */
  limit(): number;
}
