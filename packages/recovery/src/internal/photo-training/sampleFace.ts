import {
  FACE_AXES,
  faceProjection,
  type IFaceSites,
  type IPoint,
} from "../photo-runtime/face-fit/faceProjection";
import type { IFaceSample } from "./IFaceSample";

/**
 * Use the HM08 vertex definitions in packages/human/src/executable/convertHumanFaceUnits.ts
 * and its generated mirror indices in HUMAN_FACE_UNITS_HM08.ts. MPFB mesh()
 * returns metres with Z up. Project orthographically along Y, retaining Y
 * only when computing synthetic labels. No HD triangle indices are involved.
 */
export function sampleFace(vertices: Float64Array): IFaceSample {
  function site(i: number): IPoint {
    return {
      x: vertices[3 * i],
      y: vertices[3 * i + 2],
      depth: vertices[3 * i + 1],
    };
  }
  const upper = site(474);
  const lower = site(493);
  const sites: IFaceSites = {
    outerLeft: site(6807),
    outerRight: site(23),
    innerLeft: site(6855),
    innerRight: site(71),
    mouthLeft: site(7204),
    mouthRight: site(444),
    lip: site(492),
    root: site(132),
    base: site(5072),
    contact: {
      x: (upper.x + lower.x) / 2,
      y: (upper.y + lower.y) / 2,
      depth: (upper.depth + lower.depth) / 2,
    },
  };
  const projection = faceProjection(sites);
  const spatial = faceProjection(sites, true);
  if (!projection || !spatial)
    throw new Error("Degenerate HM08 face landmarks.");
  return { projection, lengths: spatial.spans.slice(0, FACE_AXES.length) };
}
