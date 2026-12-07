import type {
  IAutoMoviePlacedContactGripProps,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { Object3D } from "three";

/** A grip rule bound to a placed hand socket and prop. */
export type IAutoMovieRenderObservePlacedSceneNativeGrip = Omit<
  IAutoMoviePlacedContactGripProps,
  "kind" | "sample"
> &
  IAutoMovieRenderObservePlacedSceneNativeGrip.IBoundGrip;

/** The bound grip and its samples. */
export namespace IAutoMovieRenderObservePlacedSceneNativeGrip {
  /** The grip rule's binding to displayed native nodes. */
  export interface IBoundGrip {
    /** Discriminator of a grip bound to placed Three objects. */
    readonly kind: "scene-grip";
    /**
     * Omitted when the declared active grip cannot be observed in the placed
     * scene.
     */
    readonly sample?: IAutoMovieRenderObservePlacedSceneNativeGrip.IGripSample;
  }

  /** The placed hand and prop objects and the expected relative grip. */
  export interface IGripSample {
    /** Actual placed hand socket. */
    readonly hand: Object3D;
    /** Actual placed prop. */
    readonly prop: Object3D;
    /**
     * Expected prop frame relative to the hand, including any authored in-hand
     * motion at this instant.
     */
    readonly expected: IAutoMovieRigidTransform;
  }
}
