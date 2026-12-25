import type { IAutoMovieFilmView, IAutoMovieStagedLoad } from "@automovie/interface";
import type * as THREE from "three";

import type { STAGED_MARKS } from "./STAGED_MARKS";

/** A placed staging and the picture that its marks are drawn into. */
export interface IStagedMarkProps extends Pick<IAutoMovieFilmView.IStaged, "motion" | "sample"> {
  /** The kinds that are asked for. */
  readonly kinds: ReadonlySet<(typeof STAGED_MARKS)[number]>;

  /**
   * What the relations of the motion bear at the second of the sample, in their order. It
   * is asked only for the kind `force`.
   */
  readonly loads: () => readonly (IAutoMovieStagedLoad | null)[];

  /** The drawn model of a body, `undefined` for one that nothing shows. */
  readonly objectOf: (body: string) => THREE.Object3D | undefined;

  /** The scene in which the models stand. */
  readonly scene: THREE.Object3D;

  /** The camera whose picture gives the length of the arrows. */
  readonly camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
}
