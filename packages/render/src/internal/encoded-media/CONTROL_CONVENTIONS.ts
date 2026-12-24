import type {
  IAutoMovieControlRecord,
  IAutoMovieWholeBodyLandmark,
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
  Partial<Record<string, (facts: IControlFacts) => IAutoMovieControlRecord.IConvention>>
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
  mask: ({ semanticMask }) =>
    semanticMask === undefined || semanticMask === null
      ? { pass: "mask", kind: "by-name" }
      : {
          pass: "mask",
          kind: "semantic",
          digest: semanticMask.digest,
          entries: semanticMask.entries,
        },
  normal: () => ({ pass: "normal", kind: "camera" }),
  outline: ({ values }) => ({
    pass: "outline",
    kind: "inverted-hull",
    edgeWidth: Number(values.width),
  }),
  pose: ({ values, landmarks = [], landmarkSet }) => {
    if (landmarkSet !== undefined)
      return { pass: "pose", kind: "landmarks", set: landmarkSet };
    if (values.keypoints === "bone-segments")
      return { pass: "pose", kind: "bone-segments" };
    if (values.keypoints !== "coco-wholebody")
      return { pass: "pose", kind: "coco18", face: true, hands: true };
    return {
      pass: "pose",
      kind: "coco-wholebody",
      face: true,
      hands: true,
      // Inner face points are 40 to 90; toes 17, 18, 20 and 21.
      landmarks: landmarks.some(
        ({ index }: IAutoMovieWholeBodyLandmark): boolean => index >= 40,
      ),
      feet: landmarks.some(
        ({ index }: IAutoMovieWholeBodyLandmark): boolean =>
          index <= 22 && index !== 19 && index !== 22,
      ),
    };
  },
  albedo: () => ({ pass: "albedo", kind: "base-colour" }),
  graphics: () => ({ pass: "graphics", kind: "straight-alpha" }),
};
