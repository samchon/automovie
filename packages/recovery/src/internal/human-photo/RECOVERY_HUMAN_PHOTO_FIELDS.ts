import type { AutoMovieRecoveryHumanPhotoField } from "@automovie/interface";

/**
 * Every measure photos can set, in `AutoMovieRecoveryHumanPhotoField`
 * declaration order; `satisfies` keeps the list exactly that union.
 */
export const RECOVERY_HUMAN_PHOTO_FIELDS: readonly AutoMovieRecoveryHumanPhotoField[] =
  Object.keys({
    stature: null,
    cervicaleHeight: null,
    sideNeckPointHeight: null,
    suprasternaleHeight: null,
    acromialHeight: null,
    axillaHeight: null,
    waistHeight: null,
    glutealFurrowHeight: null,
    midpatellaHeight: null,
    calfHeight: null,
    inseam: null,
    bideltoidBreadth: null,
    chestBreadth: null,
    waistBreadth: null,
    hipBreadth: null,
    chestDepth: null,
    waistDepth: null,
    buttockDepth: null,
  } satisfies Record<AutoMovieRecoveryHumanPhotoField, null>) as AutoMovieRecoveryHumanPhotoField[];
