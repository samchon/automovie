import type { IPoint } from "./IPoint";

export interface IFaceSites {
  outerLeft: IPoint;
  outerRight: IPoint;
  innerLeft: IPoint;
  innerRight: IPoint;
  mouthLeft: IPoint;
  mouthRight: IPoint;
  lip: IPoint;
  contact: IPoint;
  root: IPoint;
  base: IPoint;
}
