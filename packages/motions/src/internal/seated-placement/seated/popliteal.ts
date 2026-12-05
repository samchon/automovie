import type { IPopliteal as ISeatedPopliteal } from "./IPopliteal";

/**
 * The popliteal height at rest, metres: the floor to the underside of the
 * thigh just behind the knee, the knee joint's height less the thigh's
 * radius, the height a seat is measured against (seated anthropometry,
 * ANSI/HFES 100-2007).
 * Parameter body: The body.
 * Returns: Metres.
 */
export function popliteal(body: ISeatedPopliteal): number {
  return (
    body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius
  );
}
