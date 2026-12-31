import {
  AutoMovieArchetypeGarmentDraft,
  AutoMovieArchetypeGarmentPiece,
  AutoMovieArchetypeHandwear,
  AutoMovieArchetypeHeadwear,
  AutoMovieArchetypeSock,
} from "@automovie/archetypes";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * Garments of one closed loop each, cut to the girth in metres of whatever they go round.
 *
 * Their other lengths grow with that girth, so one row serves an ankle and a boom.
 */
export const MATRIX_GARMENTS = {
  bandage: {
    draft: (girth: number) => AutoMovieArchetypeGarmentDraft.draft(undefined, {
      id: "bandage",
      density: 0.3,
      parts: [
        AutoMovieArchetypeGarmentPiece.wrap({
          id: "bandage", length: 1.1 * girth, overlap: 0.1 * girth, width: 0.3 * girth, courses: 1, ring: "limb", allowance: 0, origin: { x: 0, y: 0, z: 0 }, fastening: "button",
        }),
      ],
    }),
    takes: "bandage.0.button",
    loop: { type: "closure", id: "bandage.0.button" },
  },
  sock: {
    draft: (girth: number) => AutoMovieArchetypeSock.draft(undefined, {
      foot: girth, ankle: girth, cuff: girth, length: 1.2 * girth, ankleHeight: 0.7 * girth, height: 1.3 * girth,
      allowance: { seam: 0.005, cuff: 0.01 }, density: 0.2, segments: 8,
    }),
    takes: "leftCuff",
    loop: { type: "opening", id: "cuff" },
  },
  cap: {
    draft: (girth: number) => AutoMovieArchetypeHeadwear.draft(undefined, {
      girth, band: 0.05 * girth, crown: 0.27 * girth, gores: 6, allowance: 0.002, density: 0.2,
    }),
    takes: "mouth",
    loop: { type: "opening", id: "mouth" },
  },
  mitten: {
    draft: (girth: number) => AutoMovieArchetypeHandwear.draft(undefined, {
      side: "right", kind: "mitten", palm: girth / 2, thumbBase: 0.175 * girth,
      thumb: { width: 0.15 * girth, length: 0.275 * girth, gusset: 0.065 * girth },
      fingers: [{ width: 0.525 * girth, length: 0.35 * girth, gusset: 0.05 * girth }],
      allowance: 0.001, density: 0.2,
    }),
    takes: "mouth",
    loop: { type: "opening", id: "wrist" },
  },
} as const satisfies Readonly<Record<string, IMatrixGarment>>;

interface IMatrixGarment {
  readonly draft: (girth: number) => IAutoMovieGarmentDeclaration;

  /** The site by which it is taken. */
  readonly takes: string;

  /** What closes round a limb: an opening, or a strip up to its closure. */
  readonly loop: { readonly type: "opening" | "closure"; readonly id: string };
}
