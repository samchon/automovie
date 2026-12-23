import type { IAutoMovieLight, IAutoMovieSceneShadows } from "@automovie/interface";
import type * as THREE from "three";

import type { IMediumShading } from "../volumetric-lighting/IMediumShading";

/**
 * What drawing knows of one kind of light. Building, moving, shadows, their
 * memory and the haze read only this record, so a new kind is one record of
 * {@link LIGHT_KINDS}.
 */
export interface ILightKind<
  Declared extends IAutoMovieLight = IAutoMovieLight,
  Light extends THREE.Light = THREE.Light,
> {
  /** The declaration's discriminator. */
  readonly type: Declared["type"];

  /** Whether an object of a scene is a light of this kind. */
  is(object: THREE.Object3D): object is Light;

  /** A new light of three.js, aimed along its own -Z. */
  create(): Light;

  /** Write what this kind has beyond placement, colour, intensity and shadow. */
  write(light: Light, declared: Declared): void;

  /** The light's own shadow, or null for a kind that casts none. */
  shadow(
    light: Light,
  ): THREE.LightShadow<THREE.OrthographicCamera | THREE.PerspectiveCamera> | null;

  /**
   * Place the shadow's view beyond its near and far planes. It returns whether
   * the view changed.
   */
  frameShadow(light: Light, declared: IAutoMovieLight["shadow"]): boolean;

  /**
   * The width that a declared `sourceSize` means to the soft shadow filter: in
   * metres, or `2 tan(A / 2)` for an angle.
   */
  sourceWidth(size: number): number;

  /** Shadow filters that three.js draws for this kind. */
  readonly filters: readonly IAutoMovieSceneShadows["type"][];

  /** Views that one shadow map holds: six around a point, one otherwise. */
  readonly faces: 1 | 6;

  /** Whether surfaces read the lookup tables of area lights for it. */
  readonly areaTables: boolean;

  /** How the haze finds the light at a place in the air. */
  readonly medium: IMediumShading<Light>;
}
