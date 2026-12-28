import type * as THREE from "three";

/**
 * GPU composition of the same display bytes a direct canvas capture reads:
 * the copies of the canvas it mixes, the quad that mixes them and its
 * lifecycle.
 *
 * {@link createDisplayCompositor} opens one, {@link resizeDisplayCompositor}
 * resizes its copies, {@link renderDisplayComposite} mixes pictures and colours
 * and {@link disposeDisplayCompositor} closes it.
 */
export interface IDisplayCompositor {
  /** The copies' width in drawing-buffer pixels. */
  width: number;

  /** The copies' height in drawing-buffer pixels. */
  height: number;

  /** The copies of the mean so far and of the source that joins it. */
  readonly sources: readonly [THREE.FramebufferTexture, THREE.FramebufferTexture];

  /** The saved canvas picture, restored after a failed composite. */
  readonly backing: THREE.FramebufferTexture;

  /** The mixing program. */
  readonly material: THREE.RawShaderMaterial;

  /** The full-frame quad's geometry. */
  readonly geometry: THREE.PlaneGeometry;

  /** The scene holding only the quad. */
  readonly scene: THREE.Scene;

  /** A camera the quad's clip-space vertices ignore. */
  readonly camera: THREE.OrthographicCamera;

  /** Reusable window-outline texture grown on demand across composite calls. */
  outline: THREE.DataTexture | null;

  /** Scratch clear colour reused across composite calls. */
  readonly clearColor: THREE.Color;

  /** Scratch viewport vector reused across composite calls. */
  readonly viewport: THREE.Vector4;

  /** Scratch layer weight buffer reused across composite calls. */
  readonly weights: number[];

  /** Whether the compositor is closed. */
  disposed: boolean;

  /** The failure its disposal threw, kept so a repeated disposal throws it. */
  disposalFailure: { error: unknown } | undefined;

  /**
   * Set while old copies retire during a resize, so a disposal callback
   * cannot allocate a replacement meanwhile.
   */
  resizing: Error | undefined;
}
