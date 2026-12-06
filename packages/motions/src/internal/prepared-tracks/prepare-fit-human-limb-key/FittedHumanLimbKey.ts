import type { IHumanLimbKey } from "../IHumanLimbKey";

/** A fit seed, with its wrist in key coordinates for a material contact. */
export type FittedHumanLimbKey = NonNullable<IHumanLimbKey["fitted"]>;
