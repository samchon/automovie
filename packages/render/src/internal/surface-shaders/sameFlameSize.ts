import type { IAutoMovieFlameCue } from "@automovie/interface";

/** Check the size values consumed by the Engine shape reader. */
export function sameFlameSize(
  a: IAutoMovieFlameCue["size"],
  b: IAutoMovieFlameCue["size"],
): boolean {
  switch (a.kind) {
    case "small":
      return (
        b.kind === "small" && a.height === b.height && a.radius === b.radius
      );
    case "open":
      return (
        b.kind === "open" &&
        a.diameter === b.diameter &&
        a.heatRelease === b.heatRelease
      );
    case "ember":
      return b.kind === "ember" && a.radius === b.radius;
  }
}
