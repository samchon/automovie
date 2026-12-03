import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "./IHumanMaterialContactSite";

export interface IHumanPreparedMaterialContactSite
  extends IHumanMaterialContactSite {
  /** The frame sampled together with the perimeter at its opening key. */
  opening(): IHumanMaterialContactFace;
}
