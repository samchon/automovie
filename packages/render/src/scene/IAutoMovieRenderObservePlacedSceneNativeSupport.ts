import type {
  IAutoMoviePlacedContactSupportProps,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { Object3D } from "three";

/** A contact rule bound to placed Three objects and an independent local anchor. */
export type IAutoMovieRenderObservePlacedSceneNativeSupport = Omit<
  IAutoMoviePlacedContactSupportProps,
  "kind" | "sample"
> &
  IAutoMovieRenderObservePlacedSceneNativeSupport.IBoundSupport;

/** The bound support and its samples. */
export namespace IAutoMovieRenderObservePlacedSceneNativeSupport {
  /** The support rule's binding to displayed native nodes. */
  export interface IBoundSupport {
    /** Discriminator of a support bound to placed Three objects. */
    readonly kind: "scene-support";
    /**
     * Omitted when the declared active contact cannot be observed in the placed
     * scene.
     */
    readonly sample?: IAutoMovieRenderObservePlacedSceneNativeSupport.ISupportSample;
  }

  /** The placed socket and support objects and the expected anchor. */
  export interface ISupportSample {
    /** Actual selected contact socket, with its origin at the observed point. */
    readonly socket: Object3D;
    /** Actual support reference, with local positive Y pointing outward. */
    readonly support: Object3D;
    /** Independent target in support-local metres. */
    readonly anchor: IAutoMovieVector3;
  }
}
