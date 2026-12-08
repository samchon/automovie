import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * A carried base's contact windows over the whole act: the seat, the seat and
 * both thighs, both feet on the site or each on its own, or none.
 */
export function rideContacts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): IAutoMovieMotionHumanContactWindow[] {
  function on(
    site: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanContactWindow.ISupport {
    return {
      kind: "prop",
      subject: site.entity ?? context.subject,
      point: site.site,
      carries: false,
    };
  }
  function window(
    part: IAutoMovieMotionHumanContactWindow["part"],
    kind: IAutoMovieMotionHumanContactWindow["kind"],
    site: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanContactWindow {
    return { part, kind, start: 0, end: 1, support: on(site) };
  }
  switch (props.posture) {
    case "seat":
      return [window("seat", "seat", props.site)];
    case "astride":
      return [
        window("seat", "seat", props.site),
        window("leftUpperLeg", "bear", props.site),
        window("rightUpperLeg", "bear", props.site),
      ];
    case "stand":
      return [
        window("leftFoot", "plant", props.feet?.left ?? props.site),
        window("rightFoot", "plant", props.feet?.right ?? props.site),
      ];
    case "hang":
      return [];
  }
}
