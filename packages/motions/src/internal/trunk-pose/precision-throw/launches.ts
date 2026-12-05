import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanThrowObjectForm, IAutoMovieMotionPropLaunch, IAutoMovieAffordance } from "@automovie/interface";

/**
 * Add the existing spherical collision input to a precision delivery with a
 * sized ball grip.
 */
export function launches(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
  launches: IAutoMovieMotionPropLaunch[],
): IAutoMovieMotionPropLaunch[] {
  if (style !== "windmill" && style !== "cricket" && style !== "bowling")
    return launches;
  return launches.map(
    (launch: IAutoMovieMotionPropLaunch): IAutoMovieMotionPropLaunch => {
      if (launch.attitude !== undefined && launch.attitude.kind !== "fixed")
        return launch;
      const grip: IAutoMovieAffordance | undefined = context
        .prop(launch.prop)
        .prop.affordances?.find(
          (affordance: IAutoMovieAffordance): boolean =>
            affordance.id === "grip",
        );
      const diameter: number | undefined = grip?.aperture;
      if (diameter === undefined || diameter <= 0) return launch;
      return {
        ...launch,
        sphere: { radius: diameter / 2, centre: grip!.frame.translation },
      };
    },
  );
}
