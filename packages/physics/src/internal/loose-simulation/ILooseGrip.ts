import type { ILoosePass } from "./ILoosePass";
import type { ILooseSwing } from "./ILooseSwing";

/** How a place moves with one node of the system: with a point, or with a rigid body that turns. */
export interface ILooseGrip {
  /** Number of the node, or -1 for a point that is led. */
  readonly node: number;

  /** Number of the point, or -1 for a rigid body. */
  readonly point: number;

  /** Share of the movement of the node that the place takes, negative for the other side of a pair. */
  readonly share: number;

  /** From the centre of mass of a rigid body to the place, metres. `null` for a point, and for a body that only turns the place. */
  readonly arm: readonly [number, number, number] | null;

  /** How the node turns the place beside that. Absent when it does not. */
  readonly swing?: ILooseSwing;

  /** The frames of rules through which a push goes to the node, the outermost one first. Absent when there are none. */
  readonly passes?: readonly ILoosePass[];
}
