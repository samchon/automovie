/**
 * The `userData` key under which a built object keeps the stable id its display
 * name replaced.
 *
 * `buildModel` names a model's group `model.name ?? model.id` and a part's mesh
 * `part.name ?? part.id`, so the inspection path reads the display name. A
 * caller that addresses the object by its id, as a lineage subject id does,
 * needs the id too, so the builder records it here whenever the name differs,
 * and readInspectionIdentities reads it back. The value is a string, which
 * `Object3D.clone` copies through `userData` like any JSON value.
 */
export const INSPECTION_IDENTITY_KEY: string = "automovieIdentity";
