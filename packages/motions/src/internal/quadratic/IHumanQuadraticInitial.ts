import {
  prepareHumanQuadraticSubstitute,
} from "./prepareHumanQuadraticSubstitute";

/** The initial step sizes and the immutable factor of one fixed numeric model. */
export interface IHumanQuadraticInitial {
  rho: Readonly<Float64Array>;
  substitute: ReturnType<typeof prepareHumanQuadraticSubstitute>;
}
