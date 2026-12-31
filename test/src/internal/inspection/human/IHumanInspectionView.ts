/** One original orthographic still, before annotation, resizing or cropping. */
export interface IHumanInspectionView {
  /** Identity of the captured construction. */
  readonly subject: string;
  /** View identifier within the subject's capture set. */
  readonly view: string;
  /** Camera direction relative to the subject's own left and right. */
  readonly direction: "front" | "back" | "left" | "right" | "leftOblique" | "rightOblique" | "belowFront";
  /** Full figure or close-up requested for this capture. */
  readonly region: string;
  /** Render pass that produced the raster. */
  readonly pass: string;
  /** Subject pose shared by the mesh and projected samples. */
  readonly pose: string;
  /** Native raster width in pixels. */
  readonly width: number;
  /** Native raster height in pixels. */
  readonly height: number;
  /** Projection identifier used to match samples to this camera. */
  readonly projectionKey: string;
  /** World distance across one native pixel in the image plane. */
  readonly metresPerPixel: number;
  /** SHA-256 digest identifying the original still. */
  readonly sha256: string;
  /** Native pixel coordinates from the top left, traced to the same camera and sample. */
  readonly landmarks: Readonly<Record<string, {
    readonly x: number;
    readonly y: number;
    readonly visible: boolean;
    readonly source: string;
  }>>;
}
