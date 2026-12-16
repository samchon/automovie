import { SITE_BASE } from "../../SITE_BASE";
import type { IPhotoDetection } from "../../recovery/structures/IPhotoDetection";
import type { IPhotoDetectorResult } from "../../recovery/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../recovery/structures/IPhotoDetectorSession";
import type { IPhotoRegion } from "../../recovery/structures/IPhotoRegion";
import type { PhotoDetectorBackend } from "../../recovery/structures/PhotoDetectorBackend";

// Limit the selected file to 32 MiB and each working RGBA image to 8 MiB.
// Neither limit includes model tensors or the browser's native image decode.
const BUDGET = { bytes: 32 * 1024 * 1024, pixels: 2 * 1024 * 1024 };

/** Share a loaded worker only between the photos of this subject. */
export class PhotoSession {
  private worker: IPhotoDetectorSession | null = null;
  private backend: PhotoDetectorBackend = "webgl";

  public close(): void {
    this.worker?.close();
    this.worker = null;
  }

  public async read(file: File, face: IPhotoRegion | null, signal: AbortSignal): Promise<IPhotoDetectorResult<IPhotoDetection>> {
    if (file.size > BUDGET.bytes)
      return { success: false, reason: "budget", message: "Choose a file of at most 32 MiB for detection." };
    const { PhotoDetector } = await import("../../recovery/PhotoDetector");
    signal.throwIfAborted();
    const close = (): void => this.close();
    signal.addEventListener("abort", close, { once: true });
    try {
      if (!this.worker) {
        const root: string = SITE_BASE + "/models/photo";
        let opened = await PhotoDetector.open(root, this.backend, signal);
        if (!opened.success && this.backend === "webgl" &&
            (opened.reason === "backend" || opened.reason === "worker" || opened.reason === "detector")) {
          this.backend = "cpu";
          opened = await PhotoDetector.open(root, this.backend, signal);
        }
        if (!opened.success) return opened;
        if (signal.aborted) opened.value.close();
        signal.throwIfAborted();
        this.worker = opened.value;
      }
      const result = await this.worker.detect(file, BUDGET, face, signal);
      if (!result.success && (result.reason === "worker" || result.reason === "detector")) {
        this.close();
        if (this.backend === "webgl") {
          this.backend = "cpu";
          signal.throwIfAborted();
          return this.read(file, face, signal);
        }
      }
      return result;
    } finally {
      signal.removeEventListener("abort", close);
    }
  }
}
