import { PHOTO_MODEL_SET } from "../internal/photo-runtime/photo-model/PHOTO_MODEL_SET";
import { PhotoDetector } from "./runtime/PhotoDetector";
import type { IPhotoDetection } from "./runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "./runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "./runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "./runtime/structures/IPhotoDetectorSession";
import type { IPhotoModelSet } from "./runtime/structures/IPhotoModelSet";
import type { IPhotoRegion } from "./runtime/structures/IPhotoRegion";
import type { PhotoDetectorBackend } from "./runtime/structures/PhotoDetectorBackend";

/** One subject's detectors. Await each read before starting the next. */
export class AutoMovieRecoveryPhotoSession {
  private session: IPhotoDetectorSession | null = null;
  private turn: number = 0;
  private pending?: AbortController;

  /**
   * @param models The directory the installer wrote, on the page's origin.
   * @param budget Limits of the host. Without them a file of any length is
   * read, and each detector gets the pixels its model set states.
   * @param backends Backends in order of preference. When one fails, the
   * session stays with the next. Without any, every read fails as `backend`.
   * @param set The detectors to run.
   */
  public constructor(
    private readonly models: string = "/models/photo",
    private readonly budget: IPhotoDetectorBudget = {},
    private readonly backends: readonly PhotoDetectorBackend[] = [
      "webgl",
      "cpu",
    ],
    private readonly set: IPhotoModelSet = PHOTO_MODEL_SET,
  ) {}

  /** Abort an outstanding read and release the detectors before changing subjects. */
  public close(): void {
    this.pending?.abort();
    this.pending = undefined;
    this.release();
  }

  /**
   * Read one image and the regions of detectors that read one.
   *
   * While an earlier read still runs, this one fails as `busy` and the earlier
   * one goes on.
   *
   * @param file The local photo file.
   * @param face One region, several, or null to skip those detectors.
   * @param external Aborting closes the detectors.
   */
  public async read(
    file: Blob,
    face: IPhotoRegion | readonly IPhotoRegion[] | null,
    external?: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoDetection>> {
    external?.throwIfAborted();
    if (this.pending)
      return { success: false, reason: "busy", message: "Await the previous photo read or close the session." };
    if (this.budget.bytes !== undefined && file.size > this.budget.bytes)
      return { success: false, reason: "budget", message: "Choose a file within the detection byte budget." };
    if (this.backends.length === 0)
      return { success: false, reason: "backend", message: "Name at least one backend for the photo session." };
    const current: AbortController = new AbortController();
    this.pending = current;
    const signal: AbortSignal = external
      ? AbortSignal.any([external, current.signal])
      : current.signal;
    const release = (): void => this.release();
    signal.addEventListener("abort", release, { once: true });
    try {
      for (;;) {
        if (!this.session) {
          const opened: IPhotoDetectorResult<IPhotoDetectorSession> =
            await PhotoDetector.open(
              this.models,
              this.backends[this.turn],
              signal,
              this.set,
            );
          if (signal.aborted && opened.success) opened.value.close();
          signal.throwIfAborted();
          if (!opened.success) {
            if (this.advance(opened.reason)) continue;
            return opened;
          }
          this.session = opened.value;
        }
        const result: IPhotoDetectorResult<IPhotoDetection> =
          await this.session.detect(file, this.budget, face, signal);
        signal.throwIfAborted();
        if (
          result.success ||
          (result.reason !== "backend" && result.reason !== "detector")
        )
          return result;
        this.release();
        if (!this.advance(result.reason)) return result;
      }
    } finally {
      signal.removeEventListener("abort", release);
      if (this.pending === current) this.pending = undefined;
    }
  }

  /** Take the next backend after a failure that another one can avoid. */
  private advance(reason: string): boolean {
    if (
      (reason !== "backend" && reason !== "detector") ||
      this.turn + 1 >= this.backends.length
    )
      return false;
    ++this.turn;
    return true;
  }

  private release(): void {
    this.session?.close();
    this.session = null;
  }
}
