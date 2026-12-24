import type { PhysicalBalanceTypes as B } from "../../physics/dynamics/PhysicalBalanceTypes";
import type { PhysicalDisturbanceFollow as F } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";

/** Polynomial and exponential coefficients retained without closures. */
export interface IRecordedDisturbance extends Omit<
  B.IPrepareDisturbanceSpanResult,
  "sample"
> {
  readonly input: B.IPrepareDisturbanceSpanInput;
  readonly pieces: readonly PhysicalDisturbanceForm.IPiece[];
  readonly swings: readonly (Omit<F.ISwing, "at"> & { bone: string })[];
  readonly contacts: readonly F.ISpanContact[];
}
