import type { ITakeResult } from "../../structures/ITakeResult";
import type { ITakeJob } from "./ITakeJob";

/** A take request every caller of its key shares until it settles. */
export interface ITakePending {
  /** The request in the queue or on a worker. */
  job: ITakeJob;

  /** Its result. */
  result: Promise<ITakeResult>;
}
