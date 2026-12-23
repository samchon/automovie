import type { IAutoMovieInspectionUnderlay } from "@automovie/interface";

/** Write a reference image by its name and its corners or pins. */
export function writeInspectionUnderlay(
  underlay: IAutoMovieInspectionUnderlay | null,
): string | null {
  if (underlay === null) return null;
  const placement: string =
    underlay.kind === "corners"
      ? `:${underlay.min.x},${underlay.min.z},${underlay.max.x},${underlay.max.z}`
      : underlay.pins
          .map(
            ({ pixel, floor }: IAutoMovieInspectionUnderlay.IPin): string =>
              `@pin=${pixel.u},${pixel.v},${floor.x},${floor.z}`,
          )
          .join("");
  return `${underlay.name}${placement}@y=${underlay.y}@opacity=${underlay.opacity}`;
}
