import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { PARTS as HUMAN_CONTACT_WINDOW_PARTS } from "../mobility-aids/crutches/human-contact-window/PARTS";
import type { SupportWindowsContextField as ContextField } from "./SupportWindowsContextField";
import { supportContactWindow } from "./supportContactWindow";

/**
 * Describe how and where a stance contact bears.
 */
export function prepareSupportWindowsBearing(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
    ContextField
  >,
): (
  contact: IAutoMovieMotionHumanSupport.IContact,
) =>
  | Pick<IAutoMovieMotionHumanContactWindow, "part" | "kind" | "support">
  | undefined {
  const { on } = context.params;
  const { subject } = context;
  return (contact) => {
    const name: string = supportContactWindow(contact.part);
    const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
      HUMAN_CONTACT_WINDOW_PARTS.find(
        (candidate: IAutoMovieMotionHumanContactWindow["part"]): boolean =>
          candidate === name,
      );
    if (part === undefined) return undefined;
    const target: IAutoMovieMotionTarget | undefined =
      contact.target === "on" ? on : contact.target;
    const support: IAutoMovieMotionHumanContactWindow.ISupport =
      target?.kind === "prop"
        ? { kind: "prop", subject: target.subject, point: target.point }
        : target?.kind === "person"
          ? { kind: "person", subject: target.subject, region: target.region }
          : target?.kind === "self"
            ? { kind: "person", subject, region: target.region }
            : { kind: "ground" };
    return {
      part,
      kind:
        contact.kind === "grip"
          ? "grip"
          : part === "seat"
            ? "seat"
            : part === "back"
              ? "lie"
              : part === "head" || part === "chest"
                ? "bear"
                : "plant",
      support,
    };
  };
}
