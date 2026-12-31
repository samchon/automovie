import type { ILooseCharts } from "./ILooseCharts";
import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseVolume } from "./ILooseVolume";

/** The sheets and volumes of a request, which small steps move. Their points stand behind those of all cords. */
export interface ILooseMeshes {
  /** The sheets. */
  readonly sheets: readonly ILooseMeshes.ISheet[];

  /** The volumes. */
  readonly volumes: readonly ILooseMeshes.IVolume[];

  /** Square metres of surface at rest around each point of the request. 0 for one of a cord or inside a volume. */
  readonly areas: Float64Array;

  /** Number of the material around each point of the request, among those of its matter. */
  readonly kinds: Uint32Array;

  /** Least point of the connected component containing each sheet or volume point. */
  readonly components: Uint32Array;

  /** Where the points lie on the flat pieces that sheets state, or `null` where none does. */
  readonly charts: ILooseCharts | null;

  /** Least of the points that holds make one with each point of the request, or `null` where they join none. */
  readonly joins: Uint32Array | null;

  /** Two points of each side of a triangle on a surface, then of each piece of a cord. */
  readonly edges: Uint32Array;

  /** Three points of each triangle of a sheet, then of each one around a volume, whose order tells the way out. */
  readonly facets: Uint32Array;

  /** First corner of each matter's facets and the end of the last matter. */
  readonly offsets: Uint32Array;

  /** Points that something may touch: those of these triangles and of cords. */
  readonly points: Uint32Array;

  /** Points that hang together, with the share of a speed that their own damping takes in a second. */
  readonly groups: readonly { readonly points: readonly number[]; readonly damping: number }[];

  /** How many numbers all cells keep of their strain. */
  readonly wear: number;
}
export namespace ILooseMeshes {
  /** One sheet. */
  export interface ISheet {
    /** Number of its matter. */
    readonly matter: number;

    /** The sheet at the rest shape that its rig declares. */
    readonly sheet: ILooseSheet;

    /** The matter of each of its triangles. */
    readonly fabrics: readonly ILooseFabric[];

    /** First of the numbers that its triangles keep of their strain, three for each. */
    readonly wear: number;
  }

  /** One volume. */
  export interface IVolume {
    /** Number of its matter. */
    readonly matter: number;

    /** The volume at the rest shape that its rig declares. */
    readonly volume: ILooseVolume;

    /** First of the numbers that its tetrahedra keep of their strain, nine for each. */
    readonly wear: number;
  }
}
