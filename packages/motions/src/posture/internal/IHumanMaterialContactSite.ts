import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";

/*
 * A named finite feature whose geometry moves rigidly with its site.
 */
export interface IHumanMaterialContactSite {
  /*
   * Support frame that receives the contact.
   */
  support: IAutoMovieMotionHumanContactWindow.ISupport;
  /*
   * The face's origin, rotation and fixed finite perimeter at a second.
   */
  at(seconds: number): IHumanMaterialContactFace;
}
