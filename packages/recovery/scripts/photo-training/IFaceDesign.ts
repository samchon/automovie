import type { IFaceSiteTable } from "../../src/internal/photo-runtime/face-fit/IFaceSiteTable";
import type { IFaceTraining } from "./IFaceTraining";

/** How synthetic faces of one mesh are varied, measured and learned from. */
export interface IFaceDesign extends IFaceTraining {
  /** First part of every random stream's seed. */
  readonly seed: string;

  /** Signed shape modifiers of the source, each varied on its own stream. */
  readonly modifiers: readonly string[];

  /** The vertices that hold each site. */
  readonly sites: IFaceSiteTable;
}
