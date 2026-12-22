import type { IBedContact as BedContact } from "../internal/apparatus-dynamics/IBedContact";
import type { IBedSpringLoad as BedSpringLoad } from "../internal/apparatus-dynamics/IBedSpringLoad";
import type { IHangingShape as HangingShape } from "../internal/apparatus-dynamics/IHangingShape";
import type { IPendulum as Pendulum } from "../internal/apparatus-dynamics/IPendulum";
import type { IPendulumProps as PendulumProps } from "../internal/apparatus-dynamics/IPendulumProps";
import type { IShapedPendulum as ShapedPendulum } from "../internal/apparatus-dynamics/IShapedPendulum";
import type { IShapedPendulumProps as ShapedPendulumProps } from "../internal/apparatus-dynamics/IShapedPendulumProps";
import { prepareBedContact as bedContact } from "../internal/apparatus-dynamics/prepareBedContact";
import { preparePendulum as pendulum } from "../internal/apparatus-dynamics/preparePendulum";
import { prepareShapedPendulum as shapedPendulum } from "../internal/apparatus-dynamics/prepareShapedPendulum";
import { restBedDepth as bedDepth } from "../internal/apparatus-dynamics/restBedDepth";

/** Motion of a body that swings from a hold or lands on a sprung bed. */
export namespace AutoMoviePhysicsApparatusOperations {
  export type IPendulumProps = PendulumProps;
  export type IPendulum = Pendulum;
  export type IHangingShape = HangingShape;
  export type IShapedPendulumProps = ShapedPendulumProps;
  export type IShapedPendulum = ShapedPendulum;
  export type IBedSpringLoad = BedSpringLoad;
  export type IBedContact = BedContact;
  export const preparePendulum = pendulum;
  export const prepareShapedPendulum = shapedPendulum;
  export const prepareBedContact = bedContact;
  export const restBedDepth = bedDepth;
}
