import { PhotoDetector } from "./runtime/PhotoDetector";
import type { IPhotoDetection } from "./runtime/structures/IPhotoDetection";
import type { IPhotoDetectorBudget } from "./runtime/structures/IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "./runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "./runtime/structures/IPhotoDetectorSession";
import type { IPhotoRegion } from "./runtime/structures/IPhotoRegion";
import type { PhotoDetectorBackend } from "./runtime/structures/PhotoDetectorBackend";

/** One subject's detector. Await each read before starting the next. */
export class AutoMovieRecoveryPhotoSession {
  private session: IPhotoDetectorSession | null = null;
  private backend: PhotoDetectorBackend = "webgl";
  private pending?: AbortController;

  /**
   * By default a file may occupy 32 MiB and each working RGBA image 8 MiB.
   * The browser's native image decode and model tensors have separate costs.
   */
  public constructor(
    private readonly models: string = "/models/photo",
    private readonly budget: IPhotoDetectorBudget = {
      bytes: 32 * 1024 * 1024,
      pixels: 2 * 1024 * 1024,
    },
  ) {}

  /** Abort an outstanding read and release the detectors before changing subjects. */
  public close(): void {
    this.pending?.abort();
    this.pending = undefined;
    this.release();
  }

  /** Read one image and an optional face crop. Retry GPU failures once on CPU. */
  public async read(
    file: Blob,
    face: IPhotoRegion | null,
    external?: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoDetection>> {
    external?.throwIfAborted();
    if (this.pending)
      throw new Error("Await the previous photo read or close the session.");
    if (file.size > this.budget.bytes)
      return { success: false, reason: "budget", message: "Choose a file within the detection byte budget." };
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
            await PhotoDetector.open(this.models, this.backend, signal);
          if (signal.aborted && opened.success) opened.value.close();
          signal.throwIfAborted();
          if (!opened.success) {
            if (
              this.backend === "cpu" ||
              !["backend", "detector"].includes(opened.reason)
            )
              return opened;
            this.backend = "cpu";
            continue;
          }
          this.session = opened.value;
        }
        const result: IPhotoDetectorResult<IPhotoDetection> =
          await this.session.detect(file, this.budget, face, signal);
        signal.throwIfAborted();
        if (
          result.success ||
          (result.reason !== "backend" &&
          result.reason !== "detector")
        )
          return result;
        this.release();
        if (this.backend === "cpu") return result;
        this.backend = "cpu";
      }
    } finally {
      signal.removeEventListener("abort", release);
      if (this.pending === current) this.pending = undefined;
    }
  }

  private release(): void {
    this.session?.close();
    this.session = null;
  }
}
