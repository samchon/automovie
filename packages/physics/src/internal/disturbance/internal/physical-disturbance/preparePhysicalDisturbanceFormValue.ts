import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFormValue(
  form: PhysicalDisturbanceForm.IForm,
  omega: number,
): (t: number) => PhysicalIcpPlannerTools.IState {
  const { start }: PhysicalDisturbanceForm.IForm = form;
  if (form.kind === "exp") {
    const { q, r }: PhysicalDisturbanceForm.IFormExp = form;
    return (t: number): PhysicalIcpPlannerTools.IState => {
      const grow: number = Math.exp(omega * (t - start));
      return {
        position: addPhysicalDisturbanceForm(q, r, grow),
        velocity: scaledPhysicalDisturbanceForm(r, omega * grow),
      };
    };
  }
  const [a0, a1, a2, a3] = form.a;
  return (t: number): PhysicalIcpPlannerTools.IState => {
    const u: number = t - start;
    return {
      position: {
        x: a0.x + u * (a1.x + u * (a2.x + u * a3.x)),
        z: a0.z + u * (a1.z + u * (a2.z + u * a3.z)),
      },
      velocity: {
        x: a1.x + u * (2 * a2.x + 3 * u * a3.x),
        z: a1.z + u * (2 * a2.z + 3 * u * a3.z),
      },
    };
  };
}
