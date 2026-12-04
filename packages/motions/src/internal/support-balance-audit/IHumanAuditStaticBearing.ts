import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { prepareHumanSupportPatch } from "../../posture/internal/prepareHumanSupportPatch";

/** A bearing contact with the time it holds and its prepared support. */
export interface IHumanAuditStaticBearing {
  /*
   * The window.
   */
  window: IAutoMovieMotionHumanAuditMotion.IWindow;

  /*
   * Its patch's points on the posed bones and the support's placement.
   */
  patch: ReturnType<typeof prepareHumanSupportPatch>;

  /*
   * Its support's frame by film second, when its material reads one.
   */
  support: ((t: number) => IAutoMovieRigidTransform) | undefined;
}
