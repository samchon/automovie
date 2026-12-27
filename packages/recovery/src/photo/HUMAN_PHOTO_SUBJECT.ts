import type {
  AutoMovieRecoveryHumanPhotoField,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryPhotoSubject } from "../internal/contracts";

const UP: AutoMovieVector3Tuple = [0, 1, 0];
const FORWARD: AutoMovieVector3Tuple = [1, 0, 0];
const ACROSS: AutoMovieVector3Tuple = [0, 0, 1];

/** Surface owners of the drawn body without its arms. */
const TORSO: readonly string[] = [
  "trunk",
  "leg.left",
  "leg.right",
];

const HEIGHTS = [
  "waistHeight",
  "acromialHeight",
  "cervicaleHeight",
  "sideNeckPointHeight",
  "suprasternaleHeight",
  "axillaHeight",
  "glutealFurrowHeight",
  "midpatellaHeight",
  "calfHeight",
] as const satisfies readonly AutoMovieRecoveryHumanPhotoField[];

/**
 * What photos measure on a standing person, by the names of
 * `IAutoMovieHumanBodyAnatomy`. The body looks along X and Y points up.
 *
 * Each height names the landmark at its upper end. `stature` is the top of the
 * head, `floor` the standing surface, and the inseam runs from the outer ankle
 * bone to the crotch.
 */
export const HUMAN_PHOTO_SUBJECT: IAutoMovieRecoveryPhotoSubject<AutoMovieRecoveryHumanPhotoField> = {
  views: {
    front: [0, 0, -1, 0, -1, 0, -1, 0, 0],
    side: [-1, 0, 0, 0, -1, 0, 0, 0, 1],
    back: [0, 0, 1, 0, -1, 0, 1, 0, 0],
  },
  up: UP,
  base: "floor",
  distances: [
    { field: "stature", from: "floor", to: "stature", direction: UP },
    ...HEIGHTS.map((field: (typeof HEIGHTS)[number]) => ({ field, from: "floor", to: field, direction: UP })),
    { field: "inseam", from: "malleolus", to: "crotch", direction: UP },
  ],
  sections: [
    { name: "shoulders", measures: [{ field: "bideltoidBreadth", direction: ACROSS }] },
    {
      name: "chest", region: TORSO,
      measures: [{ field: "chestBreadth", direction: ACROSS }, { field: "chestDepth", direction: FORWARD }],
    },
    {
      name: "waist", level: "waistHeight", region: TORSO,
      measures: [{ field: "waistBreadth", direction: ACROSS }, { field: "waistDepth", direction: FORWARD }],
    },
    // The widest hips and the deepest buttocks lie at different heights.
    { name: "hips", region: TORSO, measures: [{ field: "hipBreadth", direction: ACROSS }] },
    { name: "buttocks", region: TORSO, measures: [{ field: "buttockDepth", direction: FORWARD }] },
  ],
  order: HEIGHTS.map((
    field: (typeof HEIGHTS)[number],
  ): readonly [string, string] => ["stature", field]),
  scales: ["stature"],
  height: "stature",
};
