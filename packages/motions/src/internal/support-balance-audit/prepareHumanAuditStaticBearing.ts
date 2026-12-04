import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { prepareHumanGroundFrame } from "../../law/internal/prepareHumanGroundFrame";
import { prepareHumanSupportPatch } from "../../posture/internal/prepareHumanSupportPatch";
import { prepareHumanAuditWindowHold } from "../floor-contact-audit/prepareHumanAuditWindowHold";
import type { IHumanAuditStaticBearing } from "./IHumanAuditStaticBearing";

/** Prepare bearing contact frames with declared load. */
export function prepareHumanAuditStaticBearing(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanAuditMotion,
  windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): (t: number) => IHumanAuditStaticBearing[] {
  const borne: readonly IAutoMovieMotionHumanAuditMotion.IWindow[] =
    windows.filter(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
        HumanContactWindow.BEARING.includes(w.contact.kind) ||
        w.contact.load !== undefined,
    );
  const holds: readonly ((t: number) => boolean)[] = borne.map(
    (w: IAutoMovieMotionHumanAuditMotion.IWindow): ((t: number) => boolean) =>
      prepareHumanAuditWindowHold(motion, w),
  );
  const patches: readonly IHumanAuditStaticBearing[] = borne.map(
    (w: IAutoMovieMotionHumanAuditMotion.IWindow): IHumanAuditStaticBearing => {
      const { support, material } = w.contact;
      const frame: IAutoMovieRigidTransform | undefined =
        material !== undefined && support.kind === "ground"
          ? prepareHumanGroundFrame(support)
          : undefined;
      return {
        window: w,
        patch: prepareHumanSupportPatch(body, w.contact),
        support: frame !== undefined
          ? (): IAutoMovieRigidTransform => ({
              position: { ...frame.position },
              rotation: { ...frame.rotation },
            })
          : material === undefined ? undefined : motion.support?.(support),
      };
    },
  );
  return (t: number): IHumanAuditStaticBearing[] =>
    patches.filter((_: IHumanAuditStaticBearing, index: number): boolean => holds[index]!(t));
}
