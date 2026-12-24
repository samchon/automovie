import type { IAutoMovieRenderDrawFrameTransport } from "../../draw/IAutoMovieRenderDrawFrameTransport";
import type { IDrawSession } from "./IDrawSession";
import type { IDrawSessionAnswer } from "./IDrawSessionAnswer";
import { boundDrawTask } from "./boundDrawTask";

/**
 * Ask the session's page one ordered call and wait for its answer, with the
 * bytes it sent through the host's binary transport when it has one.
 *
 * The call is asked of the page at once, and the page takes the session's
 * calls in the order they are asked. Its timeout starts when the session's
 * previous call answers or runs out of time, so waiting behind that call
 * spends none of it. With a `frameTransport`, `ask` receives a loopback
 * endpoint reserved for exactly `bytes` bytes, and the bytes the page posted
 * there come back as `raw`; the reservation is released however the call
 * ends.
 *
 * It rejects when the page's call throws, or does not answer within the
 * timeout, naming `what`.
 */
export async function askDrawSession<Result>(
  session: IDrawSession,
  bytes: number,
  what: string,
  ask: (endpoint: string | undefined) => Promise<Result>,
): Promise<IDrawSessionAnswer<Result>> {
  const transport: IAutoMovieRenderDrawFrameTransport | undefined =
    session.frameTransport;
  const transferId: string | undefined =
    transport === undefined
      ? undefined
      : `${session.sessionId ?? 0}-${(session.transferSequence = (session.transferSequence ?? 0) + 1)}`;
  const endpoint: string | undefined =
    transport === undefined || transferId === undefined
      ? undefined
      : transport.url(transferId, bytes);
  try {
    // Asked now so the page can place it while it reads the earlier call
    // back; timed only from the earlier call's answer.
    const earlier: Promise<void> = session.answered;
    const answer: Promise<Result> = ask(endpoint);
    // A refusal is read through `bounded`, after the earlier call answers.
    void answer.catch((): undefined => undefined);
    const bounded: Promise<Result> = earlier.then(
      (): Promise<Result> => 
        boundDrawTask(session.timeout, what, answer, session.progress),
    );
    session.answered = bounded
      .then((): void => undefined)
      .catch((): void => undefined);
    const result: Result = await bounded;
    const raw: Uint8Array | undefined =
      transport === undefined || transferId === undefined
        ? undefined
        : transport.take(transferId);
    return raw === undefined ? { result } : { result, raw };
  } finally {
    if (transport !== undefined && transferId !== undefined)
      transport.discard(transferId);
  }
}
