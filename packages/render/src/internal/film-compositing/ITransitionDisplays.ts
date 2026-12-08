import type * as THREE from "three";

import type { IDisplayCompositor } from "./IDisplayCompositor";

/**
 * The held canvas pictures of a transition's layers, the program that replays
 * them and the compositors that mix them.
 *
 * {@link createTransitionDisplays} opens one, {@link holdTransitionDisplay}
 * copies the canvas into a slot, {@link compositeTransitionDisplays} mixes the
 * held slots onto the canvas, {@link drawTransitionOverlay} draws `overlay`
 * over it and {@link disposeTransitionDisplays} releases it.
 */
export interface ITransitionDisplays {
  /**
   * The scene a picture's display overlays are attached to while
   * {@link drawTransitionOverlay} draws them; it holds nothing else.
   */
  readonly overlay: THREE.Scene;

  /** The held copies, by slot. */
  readonly copies: (THREE.FramebufferTexture | undefined)[];

  /** The raw copy program a replay draws. */
  readonly material: THREE.RawShaderMaterial;

  /** The full-frame quad the replay draws. */
  readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial>;

  /** The scene holding only the quad. */
  readonly frame: THREE.Scene;

  /** A camera the quad's clip-space vertices ignore; `render` needs one. */
  readonly camera: THREE.OrthographicCamera;

  /** The fade compositor; its copies are sized at the first composite. */
  readonly fade: IDisplayCompositor;

  /** The dissolve compositor; its copies are sized at the first composite. */
  readonly dissolve: IDisplayCompositor;
}
