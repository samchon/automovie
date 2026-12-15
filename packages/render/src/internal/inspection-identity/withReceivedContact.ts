import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";

/**
 * The witness with the rule's received evidence at this clock: a zero contact
 * count when confirmed absent, the received separation when measured, and the
 * normal impulse when the measured pair touched with solver evidence.
 */
export function withReceivedContact(
  witness: IAutoMovieInspectionDiagnostics.IWitness,
  rule: IAutoMovieRenderObservePlacedSceneCheck,
  time: IAutoMovieInspectionDiagnostics.ITime | undefined,
): IAutoMovieInspectionDiagnostics.IWitness {
  const touch: IAutoMovieRenderObservePlacedSceneCheck["observedContact"] =
    rule.observedContact;
  if (touch === undefined || touch.seconds !== time?.filmTime) return witness;
  if (touch.success && touch.type === "absent")
    return {
      ...witness,
      measurements: [
        ...(witness.measurements ?? []),
        { name: "received-contacts", value: 0, unit: "count" },
      ],
    };
  if (!touch.success || touch.type !== "measured") return witness;
  const received: IAutoMovieInspectionDiagnostics.IMeasurement[] = [
    { name: "received-separation", value: touch.separation, unit: "m" },
  ];
  if (touch.separation <= 0 && touch.impulse !== null && touch.impulse >= 0)
    received.push({
      name: "received-normal-impulse",
      value: touch.impulse,
      unit: "N s",
    });
  return {
    ...witness,
    measurements: [...(witness.measurements ?? []), ...received],
  };
}
