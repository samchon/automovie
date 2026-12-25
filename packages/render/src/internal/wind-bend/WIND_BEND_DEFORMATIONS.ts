import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";

/** Wind-bend deformations registered by {@link createWindBendDeformation}. */
export const WIND_BEND_DEFORMATIONS: WeakSet<IVertexDeformation> = new WeakSet();
