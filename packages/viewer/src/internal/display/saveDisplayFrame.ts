import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { createViewerDisplayPublication } from "./createViewerDisplayPublication";

/**
 * Copy completed displays, encode them and hand them to the caller's `send`
 * with bounded work.
 *
 * The caller owns completion, display facts and commitment. One encode and
 * send runs at a time and only the latest copy waits; a newer copy releases
 * the surface of the one it replaces, and a failed copy keeps the pending and
 * published frames. `prepare` stages a copy without starting a send, and
 * `commit` sends the staged copy or copies the active display. `commit` and
 * `changed` report only whether the synchronous copy succeeded; a later failure
 * goes to `failed`, or to the console without one, and certifies no saved file.
 *
 * @param props The canvas or paint port, the metadata observer, the receiver
 *   and the optional bitmap retention port.
 * @returns The publication's lifecycle controls.
 */
export function saveDisplayFrame(
  props: AutoMovieViewerDisplay.ISaveRequest,
): AutoMovieViewerDisplay.IPublication {
  let sequence: number = 0;
  let running: boolean = false;
  let pending: ISnapshot | undefined;
  const cancellation: AbortController = new AbortController();
  function fail(cause: unknown): void {
    if (props.failed !== undefined) props.failed(cause);
    else console.warn("The displayed frame was not saved.", cause);
  }
  function snapshot(): ISnapshot | undefined {
    const observed: AutoMovieViewerDisplay.IDisplayMetadata | undefined =
      props.observe();
    if (observed === undefined || !publication.active()) return undefined;
    const facts: AutoMovieViewerDisplay.IDisplayMetadata =
      structuredClone(observed);
    const surface: HTMLCanvasElement = document.createElement("canvas");
    try {
      if (props.paint !== undefined) props.paint(surface);
      else {
        surface.width = props.canvas.width;
        surface.height = props.canvas.height;
        const context: CanvasRenderingContext2D | null =
          surface.getContext("2d");
        if (context === null)
          throw new Error(
            "A 2D surface is required to retain the completed display.",
          );
        context.drawImage(props.canvas, 0, 0);
      }
      return {
        surface,
        facts,
        width: surface.width,
        height: surface.height,
        displayedAt: new Date().toISOString(),
      };
    } catch (cause) {
      drop(surface);
      throw cause;
    }
  }
  async function flush(session: string, generation: number): Promise<void> {
    if (pending === undefined || running || !publication.active()) return;
    const { surface, facts, width, height, displayedAt }: ISnapshot = pending;
    pending = undefined;
    running = true;
    const order: number = ++sequence;
    try {
      const picture: Blob = await encode(surface, props.format);
      if (!publication.active()) return;
      if (props.retain !== undefined) {
        props.retain(picture);
        if (!publication.active()) return;
      }
      await props.send(
        {
          picture,
          metadata: {
            ...facts,
            width,
            height,
            displayedAt,
            session,
            generation,
            sequence: order,
          },
        },
        cancellation.signal,
      );
    } catch (cause) {
      if (!cancellation.signal.aborted) fail(cause);
    } finally {
      drop(surface);
      running = false;
      if (pending !== undefined && publication.active())
        void flush(latest.session, latest.generation);
    }
  }
  let latest: IIdentity = { session: "", generation: 0 };
  const publication: AutoMovieViewerDisplay.IPublication =
    createViewerDisplayPublication({
      copy: (): boolean => {
        try {
          const completed: ISnapshot | undefined = snapshot();
          if (completed === undefined) return false;
          if (!publication.active()) {
            drop(completed.surface);
            return false;
          }
          if (pending !== undefined) drop(pending.surface);
          pending = completed;
          return true;
        } catch (cause) {
          if (publication.active()) fail(cause);
          return false;
        }
      },
      start: (session: string, generation: number): void => {
        latest = { session, generation };
        void flush(session, generation);
      },
      release: (): void => {
        cancellation.abort();
        if (pending !== undefined) drop(pending.surface);
        pending = undefined;
      },
    });
  return publication;
}

/** Give back the pixels of a copy. */
function drop(surface: HTMLCanvasElement): void {
  surface.width = 0;
  surface.height = 0;
}

/** Encode a copy and give back its pixels. */
function encode(
  surface: HTMLCanvasElement,
  format: AutoMovieViewerDisplay.IPictureFormat | undefined,
): Promise<Blob> {
  return new Promise<Blob>(
    (
      resolve: (value: Blob) => void,
      reject: (reason: unknown) => void,
    ): void => {
      surface.toBlob(
        (value: Blob | null): void =>
          value === null
            ? reject(new Error("The displayed frame could not be encoded."))
            : resolve(value),
        format?.type,
        format?.quality,
      );
      // The standard copies pixels before asynchronous serialization.
      drop(surface);
    },
  );
}

/** A copied display and what was observed with it. */
interface ISnapshot {
  readonly surface: HTMLCanvasElement;
  readonly facts: AutoMovieViewerDisplay.IDisplayMetadata;
  readonly width: number;
  readonly height: number;
  readonly displayedAt: string;
}

/** The session and generation a copy is published under. */
interface IIdentity {
  readonly session: string;
  readonly generation: number;
}
