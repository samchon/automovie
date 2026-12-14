import type {
  IAutoMovieHingedChainGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A prepared hinge and the reference geometry at its preferred twist. */
export interface IPreparedLimbGeometryReader {
  (
    parent: IAutoMovieRigidTransform,
    target: IAutoMovieVector3,
    twist: number,
  ): IAutoMovieHingedChainGeometry;
  reference: Pick<IAutoMovieHingedChainGeometry, "midOffset" | "midRest" | "endOffset" | "hinge">;
}
