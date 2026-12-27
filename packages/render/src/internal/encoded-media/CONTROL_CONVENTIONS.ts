import type {
  IAutoMovieControlRecord,
  IAutoMovieMaskColor,
} from "@automovie/interface";

import type { IControlFacts } from "./IControlFacts";

/**
 * How the pixels of each built-in pass are read, by the pass's id. A pass that
 * is not listed is recorded in its own words.
 *
 * The `mask` pass picks its palette in the page, so its convention comes from
 * the palette the page reported: semantic with the palette's digest and
 * entries, or by name when the scene carries none.
 */
export const CONTROL_CONVENTIONS: Readonly<
  Partial<Record<string, (
    facts: IControlFacts,
  ) => IAutoMovieControlRecord.IConvention>>
> = {
  depth: ({ values, depth }) =>
    depth === "relative" || (depth === undefined && values.range === "relative")
      ? { pass: "depth", kind: "relative-inverse", near: "bright" }
      : {
          pass: "depth",
          kind: depth?.law ?? (values.range === "inverse" ? "inverse" : "linear"),
          ranges: [
            ...(depth?.ranges ?? [
              {
                frame: 0,
                nearMetres: Number(values.near),
                farMetres: Number(values.far),
              },
            ]),
          ],
        },
  mask: ({ semanticMask, maskColors = [] }) =>
    semanticMask === undefined || semanticMask === null
      ? {
          pass: "mask",
          kind: "by-name",
          colors: [...maskColors].sort((
            a: IAutoMovieMaskColor,
            b: IAutoMovieMaskColor,
          ): number => (a.address < b.address ? -1 : a.address > b.address ? 1 : 0)),
        }
      : {
          pass: "mask",
          kind: "semantic",
          digest: semanticMask.digest,
          entries: semanticMask.entries,
        },
  normal: () => ({ pass: "normal", kind: "camera" }),
  pose: ({ values: { keypoints }, landmarkSet }) =>
    keypoints === "bone-segments"
      ? { pass: "pose", kind: "bone-segments" }
      : {
          pass: "pose",
          kind: "landmarks",
          // Without a body that has the set, the frames are black.
          set: landmarkSet ?? {
            id: String(keypoints),
            label: String(keypoints),
            points: [],
            layers: [],
          },
        },
  albedo: () => ({ pass: "albedo", kind: "base-colour" }),
  graphics: () => ({ pass: "graphics", kind: "straight-alpha" }),
};
