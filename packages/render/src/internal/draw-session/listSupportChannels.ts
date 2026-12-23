import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import type { ITrailSupport } from "../diagnostic-overlays/ITrailSupport";

/**
 * What is measured of a trail's bound support in one placed sample, as channels
 * of the trail: the support, where the socket is on it, and how far that lies
 * from the declared anchor across and along the surface.
 *
 * A support that could not be measured is named so, and its numbers have no
 * value there.
 */
export function listSupportChannels(
  path: string,
  support: ITrailSupport,
): IAutoMovieRenderTrailChannel[] {
  const base: Pick<IAutoMovieRenderTrailChannel, "owner" | "path"> = {
    owner: "the bound support",
    path,
  };
  return [
    {
      ...base,
      type: "text",
      id: "support",
      label: "Support",
      unit: "",
      read: (): string =>
        support.success ? support.path || "scene root" : "not found",
    },
    {
      ...base,
      type: "vector",
      space: "local",
      id: "support.place",
      label: "Place on the support",
      unit: "m",
      read: (): IAutoMovieVector3 | null =>
        support.success ? support.local : null,
    },
    {
      ...base,
      type: "scalar",
      id: "support.gap",
      label: "Gap to the support",
      unit: "m",
      read: (): number | null => (support.success ? support.gap : null),
    },
    {
      ...base,
      type: "scalar",
      id: "support.slip",
      label: "Slip on the support",
      unit: "m",
      read: (): number | null => (support.success ? support.slip : null),
    },
  ];
}
