import type { IAutoMovieModelProducts } from "@automovie/interface";

/** What the binding of a staged body reads of a joint of its model. */
export type IStagedJoint = Pick<IAutoMovieModelProducts.IJoint, "id" | "parts" | "axes">;
