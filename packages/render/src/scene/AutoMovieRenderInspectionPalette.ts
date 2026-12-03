import type { IAutoMovieMeshDefect } from "@automovie/interface";

/**
 * Colours the inspection itself owns, as sRGB hex: the flag every anomaly
 * takes, the kinds it measures on meshes, defects and edges, and the surface
 * colours of its two shades.
 *
 * Supplied marks bring their own colours, so this table lists no curve, joint
 * or contact. A mark kind may take none of the reserved colours: the flag
 * always, `clay` under the clay shade, `front` and `back` under the faces
 * shade.
 *
 * | Use                                       | Colour             |
 * | ----------------------------------------- | ------------------ |
 * | Flagged mark of any kind                  | Magenta `ff00ff`   |
 * | Open edge                                 | Red `ff3b30`       |
 * | Non-manifold edge                         | Purple `b14aff`    |
 * | Inconsistent edge                         | Yellow `ffcc00`    |
 * | Degenerate triangle                       | White `ffffff`     |
 * | Sliver triangle                           | Orange `ff9500`    |
 * | Mesh edge                                 | Dark blue `2b3a67` |
 * | Clay surface                              | Grey `bdbdbd`      |
 * | Front of a surface, under the faces shade | Grey `b0b0b0`      |
 * | Back of a surface, under the faces shade  | Maroon `8b1a1a`    |
 * | Parts entering at build-up stage 1 to 9   | `stage`, in order  |
 *
 * The stage colours are blue `4e79a7`, orange `f28e2b`, red `e15759`, teal
 * `76b7b2`, green `59a14f`, yellow `edc948`, purple `b07aa1`, pink `ff9da7` and
 * brown `9c755f`, distinct from each other and from every colour above.
 */
export const AutoMovieRenderInspectionPalette: AutoMovieRenderInspectionPalette.IColors =
  {
    flagged: 0xff00ff,
    defect: {
      open: 0xff3b30,
      "non-manifold": 0xb14aff,
      inconsistent: 0xffcc00,
      degenerate: 0xffffff,
      sliver: 0xff9500,
    },
    edge: 0x2b3a67,
    clay: 0xbdbdbd,
    front: 0xb0b0b0,
    back: 0x8b1a1a,
    stage: [
      { name: "blue", color: 0x4e79a7 },
      { name: "orange", color: 0xf28e2b },
      { name: "red", color: 0xe15759 },
      { name: "teal", color: 0x76b7b2 },
      { name: "green", color: 0x59a14f },
      { name: "yellow", color: 0xedc948 },
      { name: "purple", color: 0xb07aa1 },
      { name: "pink", color: 0xff9da7 },
      { name: "brown", color: 0x9c755f },
    ],
  };

/** Named shapes and data of `AutoMovieRenderInspectionPalette`. */
export namespace AutoMovieRenderInspectionPalette {
  /** The inspection's colours by role, as 24-bit RGB values. */
  export interface IColors {
    /** Colour of a flagged mark, whatever its kind. */
    readonly flagged: number;
    /** Colour of a measured mesh defect, by its kind. */
    readonly defect: Readonly<Record<IAutoMovieMeshDefect.Kind, number>>;
    /**
     * Colour of a mesh's triangle edges, dark so they read over the clay grey
     * and apart from every shade's colours.
     */
    readonly edge: number;
    /** Surface colour of the clay shade, before lighting. */
    readonly clay: number;
    /** Colour of a surface seen from its front under the faces shade. */
    readonly front: number;
    /** Colour of a surface seen from its back under the faces shade. */
    readonly back: number;
    /**
     * Colour of a part by the build-up stage it enters at, the first stage
     * first; a capture colours at most this many stages.
     */
    readonly stage: readonly IStageColor[];
  }

  /** One build-up stage colour and the name a sheet caption writes for it. */
  export interface IStageColor {
    /**
     * Plain colour name in lower-case letters, which the sheet's caption font
     * draws, so a legend reads the colour without a swatch.
     */
    readonly name: string;
    /** The colour as sRGB hex. */
    readonly color: number;
  }
}
