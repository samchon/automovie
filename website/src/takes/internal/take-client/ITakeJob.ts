import type { ITakeRequest } from "../../structures/ITakeRequest";
import type { ITakeResponse } from "../../structures/ITakeResponse";
import type { ITakeSlot } from "./ITakeSlot";

/** One request in a take client's queue or on a worker. */
export interface ITakeJob {
  /** What is asked. */
  request: ITakeRequest;

  /**
   * The identity its caller gave the composition, which the worker that
   * answers it keeps as the performance it built.
   */
  key: string;

  /**
   * The worker that must answer it, as one that built the performance a
   * verdict reads; any when null.
   */
  owner: ITakeSlot | null;

  /** Views still waiting for it; a queued take nobody waits for is dropped. */
  waiting: number;

  /** Settle it with the worker's answer. */
  answer(response: ITakeResponse): void;

  /** Settle it with a failure of the worker itself. */
  fail(error: Error): void;
}
