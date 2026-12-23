import type {
  AutoMovieGuidePass,
  IAutoMovieControlRecord,
  IAutoMovieLandmarkSet,
  IAutoMovieSemanticMask,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";

import type { IControlDepth } from "../delivery-verification/IControlDepth";
import { DEFAULT_DEPTH_RANGE } from "../render-modes/DEFAULT_DEPTH_RANGE";
import { EDGE_WIDTH } from "../render-modes/EDGE_WIDTH";

/**
 * The pixel convention a control channel was drawn with, as the draw page
 * draws it.
 *
 * The draw page applies every pass through `applyRenderMode` with its
 * defaults unless the run selects a preset: `depth` normalizes over the run's
 * metric ranges as `linear` or `inverse`, or per frame over the frame's own
 * inverse-depth minimum/maximum as `relative-inverse`; `pose` draws COCO-18
 * keypoints with hands as `coco18` or `coco-wholebody`, bone segments as
 * `bone-segments`, or a landmark set of the subject's own bodies.
 * `outline` extrudes by `EDGE_WIDTH`. The `mask` pass picks its palette in
 * the page, so its convention comes from the palette the page reported:
 * semantic with the palette's digest and entries, or by name when the
 * scene carries none.
 *
 * @param pass The control pass the channel was drawn with.
 * @param semanticMask The palette the page reported, or null when the scene
 *   carries none.
 * @param presets The depth/pose presets the run selected, when it did, the
 *   whole-body landmarks the pose pass was given, and the subject's landmark
 *   set the page reported.
 * @returns The convention a reader of the channel's pixels needs.
 */
export function controlConvention(
  pass: Exclude<AutoMovieGuidePass, "beauty">,
  semanticMask: IAutoMovieSemanticMask | null,
  presets?: {
    depth?: "relative" | IControlDepth;
    pose?: string;
    landmarks?: readonly IAutoMovieWholeBodyLandmark[];
    landmarkSet?: IAutoMovieLandmarkSet;
  },
): IAutoMovieControlRecord.IConvention {
  switch (pass) {
    case "depth":
      return presets?.depth === "relative"
        ? { pass, kind: "relative-inverse", near: "bright" }
        : {
            pass,
            kind: presets?.depth?.law ?? DEFAULT_DEPTH_RANGE.law,
            ranges: [
              ...(presets?.depth?.ranges ?? [
                {
                  frame: 0,
                  nearMetres: DEFAULT_DEPTH_RANGE.near,
                  farMetres: DEFAULT_DEPTH_RANGE.far,
                },
              ]),
            ],
          };
    case "mask":
      return semanticMask === null
        ? { pass, kind: "by-name" }
        : {
            pass,
            kind: "semantic",
            digest: semanticMask.digest,
            entries: semanticMask.entries,
          };
    case "normal":
      return { pass, kind: "camera" };
    case "outline":
      return {
        pass,
        kind: "inverted-hull",
        edgeWidth: EDGE_WIDTH,
      };
    case "pose":
      if (presets?.landmarkSet !== undefined)
        return { pass, kind: "landmarks", set: presets.landmarkSet };
      return presets?.pose === "bone-segments"
        ? { pass, kind: "bone-segments" }
        : presets?.pose === "coco-wholebody"
          ? {
              pass,
              kind: "coco-wholebody",
              face: true,
              hands: true,
              // Inner face points are 40 to 90; toes 17, 18, 20 and 21.
              landmarks: (presets.landmarks ?? []).some(
                ({ index }: IAutoMovieWholeBodyLandmark): boolean => index >= 40,
              ),
              feet: (presets.landmarks ?? []).some(
                ({ index }: IAutoMovieWholeBodyLandmark): boolean =>
                  index <= 22 && index !== 19 && index !== 22,
              ),
            }
          : { pass, kind: "coco18", face: true, hands: true };
    case "albedo":
      return { pass, kind: "base-colour" };
    case "graphics":
      return { pass, kind: "straight-alpha" };
  }
}
