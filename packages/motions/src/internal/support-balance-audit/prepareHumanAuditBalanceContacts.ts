import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { prepareHumanAuditWindowHold } from "../floor-contact-audit/prepareHumanAuditWindowHold";
import type { IHumanAuditBalanceContact } from "./IHumanAuditBalanceContact";

/** Prepare contact bounds and support kinds in authored order. */
export function prepareHumanAuditBalanceContacts(
  motion: IAutoMovieMotionHumanAuditMotion,
  windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): IHumanAuditBalanceContact[] {
  return windows.map(
    (w: IAutoMovieMotionHumanAuditMotion.IWindow): IHumanAuditBalanceContact => ({
      contact: w.contact,
      start: w.start,
      end: w.end,
      holds: prepareHumanAuditWindowHold(motion, w),
      foot:
        w.contact.part === "leftFoot"
          ? "left"
          : w.contact.part === "rightFoot"
            ? "right"
            : undefined,
      ground: w.contact.support.kind === "ground",
      plant: w.contact.kind === "plant",
      bear: w.contact.kind === "bear",
      takes: w.contact.kind !== "grip" && w.contact.kind !== "strike",
    }),
  );
}
