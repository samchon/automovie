import type {
  IAutoMoviePlacedContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { Object3D } from "three";

/** A grip rule bound to a placed hand socket and prop. */
export type IAutoMovieRenderObservePlacedSceneNativeGrip = Omit<
  IAutoMoviePlacedContact.IGripProps,
  "kind" | "sample"
> &
  IAutoMovieRenderObservePlacedSceneNativeGrip.IBoundGrip;

export namespace IAutoMovieRenderObservePlacedSceneNativeGrip {
  export interface IBoundGrip {
    readonly kind: "scene-grip";
    readonly sample?: IAutoMovieRenderObservePlacedSceneNativeGrip.IGripSample;
  }

  export interface IGripSample {
    readonly hand: Object3D;
    readonly prop: Object3D;
    readonly expected: IAutoMovieRigidTransform;
  }
}
