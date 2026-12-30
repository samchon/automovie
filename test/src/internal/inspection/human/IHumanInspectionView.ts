/** One original orthographic still, before annotation, resizing or cropping. */
export interface IHumanInspectionView {
  readonly subject: string;
  readonly view: string;
  readonly direction: "front" | "back" | "left" | "right" | "leftOblique" | "rightOblique" | "belowFront";
  readonly region: string;
  readonly pass: string;
  readonly pose: string;
  readonly width: number;
  readonly height: number;
  readonly projectionKey: string;
  readonly metresPerPixel: number;
  readonly sha256: string;
  /** Native pixel coordinates from the top left, traced to the same camera and sample. */
  readonly landmarks: Readonly<Record<string, {
    readonly x: number;
    readonly y: number;
    readonly visible: boolean;
    readonly source: string;
  }>>;
}

/** A missing or hidden anatomical point cannot silently shrink a requested crop. */
export interface IHumanInspectionRegion {
  readonly name: string;
  readonly side: "left" | "right" | "midline";
  readonly box: readonly [x: number, y: number, width: number, height: number] | null;
  readonly missing: readonly string[];
}
