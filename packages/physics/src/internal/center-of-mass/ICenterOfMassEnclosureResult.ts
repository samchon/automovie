import type { ICenterOfMassEnclosure } from "./ICenterOfMassEnclosure";

/** Discriminated result of resolving a posed rig's centre of mass with rounding enclosures. */
export type ICenterOfMassEnclosureResult =
  | {
      readonly success: true;
      readonly value: ICenterOfMassEnclosure;
    }
  | {
      readonly success: false;
      readonly termination: "missingEvidence" | "invalidInput" | "nonfinite";
      readonly reason: string;
    };
