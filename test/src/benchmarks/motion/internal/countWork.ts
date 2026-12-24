import { subscribe, unsubscribe } from "node:diagnostics_channel";

/**
 * Add up the work the engine publishes until `read` is called.
 *
 * @todo Waits for `compiler` to declare this channel and for the packages to
 *   publish on it: poses composed, shape pairs measured, solver iterations and
 *   broad phase pairs. Then the channel's name and message come from `compiler`.
 *   Until then `read` fails, because nothing is published.
 */
export function countWork(): countWork.ICounter {
  const counts: Record<string, number> = {};
  function add(message: unknown): void {
    const { name, amount } = message as IWork;
    counts[name] = (counts[name] ?? 0) + amount;
  }
  subscribe(CHANNEL, add);
  return {
    read: (): Readonly<Record<string, number>> => {
      unsubscribe(CHANNEL, add);
      if (Object.keys(counts).length === 0)
        throw new Error(`No package published its work on ${CHANNEL}.`);
      return counts;
    },
  };
}

/** The result of {@link countWork}. */
export declare namespace countWork {
  /** A count that runs until it is read. */
  export interface ICounter {
    /** Stop counting and give the amounts by name. */
    read(): Readonly<Record<string, number>>;
  }
}

/** The channel on which an engine package says what work it did. */
const CHANNEL = "automovie:work";

/** One message of the channel: what was done and how often. */
interface IWork {
  readonly name: string;
  readonly amount: number;
}
