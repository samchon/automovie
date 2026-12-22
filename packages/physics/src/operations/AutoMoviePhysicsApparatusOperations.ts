import type { IBedContact as BedContact } from "../internal/apparatus-dynamics/IBedContact";
import type { IBedSpringLoad as BedSpringLoad } from "../internal/apparatus-dynamics/IBedSpringLoad";
import type { IPendulum as Pendulum } from "../internal/apparatus-dynamics/IPendulum";
import type { IPendulumProps as PendulumProps } from "../internal/apparatus-dynamics/IPendulumProps";
import { prepareBedContact as bedContact } from "../internal/apparatus-dynamics/prepareBedContact";
import { preparePendulum as pendulum } from "../internal/apparatus-dynamics/preparePendulum";
import { restBedDepth as bedDepth } from "../internal/apparatus-dynamics/restBedDepth";

/** Exact motion of a rigid body on a swinging hold or a springing bed. */
export namespace AutoMoviePhysicsApparatusOperations {
  export type IPendulumProps = PendulumProps;
  export type IPendulum = Pendulum;
  export type IBedSpringLoad = BedSpringLoad;
  export type IBedContact = BedContact;
  export const preparePendulum = pendulum;
  export const prepareBedContact = bedContact;
  export const restBedDepth = bedDepth;
}
