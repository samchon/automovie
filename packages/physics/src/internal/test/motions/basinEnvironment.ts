import type { IAutoMovieSpaceLayer } from "@automovie/interface";

/**
 * Build the original one-space basin environment and six bounding halfspaces.
 * Optional metre extents and identities retain their defaults; this source-data
 * fixture creates fresh records without validating geometry or installing a
 * water renderer.
 */
export function basinEnvironment(
  props: {
    id?: string;
    space?: string;
    /** Half-extent of the basin box on `x`/`z`, centred on the origin. */
    half?: number;
    /** Floor height of the basin box. */
    floor?: number;
    /** Ceiling height of the basin box. */
    ceiling?: number;
  } = {},
): IAutoMovieSpaceLayer {
  const id: string = props.id ?? "atrium";
  const space: string = props.space ?? "atrium-basin";
  const half: number = props.half ?? 8;
  const floor: number = props.floor ?? -1;
  const ceiling: number = props.ceiling ?? 4;
  return {
    id,
    units: [{ id: "unit", spaces: [space] }],
    elements: [{ id: "root", kind: "building", space }],
    spaces: [
      {
        id: space,
        kind: "room",
        parent: null,
        cells: [
          {
            id: "basin-cell",
            planes: [
              { normal: { x: -1, y: 0, z: 0 }, offset: half },
              { normal: { x: 1, y: 0, z: 0 }, offset: half },
              { normal: { x: 0, y: -1, z: 0 }, offset: -floor },
              { normal: { x: 0, y: 1, z: 0 }, offset: ceiling },
              { normal: { x: 0, y: 0, z: -1 }, offset: half },
              { normal: { x: 0, y: 0, z: 1 }, offset: half },
            ],
          },
        ],
      },
    ],
    boundaries: [
      { id: "coping", kind: "wall", spaces: [space], elements: [] },
      { id: "elsewhere", kind: "wall", spaces: ["other"], elements: [] },
    ],
    openings: [],
    connectors: [],
  };
}
