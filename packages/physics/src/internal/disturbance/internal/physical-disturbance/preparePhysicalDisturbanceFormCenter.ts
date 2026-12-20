import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import type { IPhysicalDisturbanceFormCenterError } from "./IPhysicalDisturbanceFormCenterError";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormParticular } from "./preparePhysicalDisturbanceFormParticular";

export function preparePhysicalDisturbanceFormCenter(
  piece: PhysicalDisturbanceForm.IPiece,
  omega: number,
): (t: number) => PhysicalIcpPlannerTools.IFloor {
  const particular: (
    t: number,
  ) => PhysicalIcpPlannerTools.IFloor = preparePhysicalDisturbanceFormParticular(
    piece.form,
    omega,
  );
  const { start }: PhysicalDisturbanceForm.IPiece = piece;
  const errors: readonly IPhysicalDisturbanceFormCenterError[] = piece.errors.map(
    (
      error: PhysicalDisturbanceForm.IPieceError,
    ): IPhysicalDisturbanceFormCenterError => ({
      b: error.b,
      rate: error.rate,
      gain: omega / (omega - error.rate),
    }),
  );
  function at(u: number): PhysicalIcpPlannerTools.IFloor {
    let c: PhysicalIcpPlannerTools.IFloor = particular(start + u);
    for (const error of errors)
      c =
        addPhysicalDisturbanceForm(c, error.b, error.gain * Math.exp(-error.rate * u));
    return c;
  }
  const homogeneous: PhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
    piece.c0,
    at(0),
    -1,
  );
  return (t: number): PhysicalIcpPlannerTools.IFloor => {
    const u: number = t - start;
    return addPhysicalDisturbanceForm(at(u), homogeneous, Math.exp(-omega * u));
  };
}
