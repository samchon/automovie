/**
 * Mode controlling how rotational nonlinear shape casting handles initial
 * overlap at `startTime` (`dimforge/parry@b3c3584ce9`, Apache-2.0).
 */
export type NonlinearShapeCastMode =
  | { readonly type: "stopAtPenetration" }
  | {
      readonly type: "directional";
      /** Sum of both shapes' linear CCD thicknesses in metres. */
      readonly sumLinearThickness: number;
      /** Maximum of both shapes' angular CCD thicknesses in radians. */
      readonly maxAngularThickness: number;
    };
