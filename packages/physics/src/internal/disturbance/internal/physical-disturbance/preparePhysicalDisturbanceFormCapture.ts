import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

export function preparePhysicalDisturbanceFormCapture(
  piece: PhysicalDisturbanceForm.IPiece,
  omega: number,
): (t: number) => PhysicalIcpPlannerTools.IState {
  const value: (
    t: number,
  ) => PhysicalIcpPlannerTools.IState = preparePhysicalDisturbanceFormValue(
    piece.form,
    omega,
  );
  const { start, errors }: PhysicalDisturbanceForm.IPiece = piece;
  return (t: number): PhysicalIcpPlannerTools.IState => {
    const base: PhysicalIcpPlannerTools.IState = value(t);
    const u: number = t - start;
    let position: PhysicalIcpPlannerTools.IFloor = base.position;
    let velocity: PhysicalIcpPlannerTools.IFloor = base.velocity;
    for (const error of errors) {
      const decay: number = Math.exp(-error.rate * u);
      position = addPhysicalDisturbanceForm(position, error.b, decay);
      velocity =
        addPhysicalDisturbanceForm(velocity, error.b, -error.rate * decay);
    }
    return { position, velocity };
  };
}
