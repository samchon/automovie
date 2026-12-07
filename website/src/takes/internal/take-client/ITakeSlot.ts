import type { ITakeJob } from "./ITakeJob";
import type { ITakeWorker } from "./ITakeWorker";

/** One worker of a take client's pool. */
export interface ITakeSlot {
  /** The worker. */
  worker: ITakeWorker;

  /** The request it is answering; null while idle. */
  job: ITakeJob | null;
}
