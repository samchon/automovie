import type { IRates } from "./IRates";
import type { IWrenchRates } from "./IWrenchRates";
import { addRates } from "./addRates";
import { multiplyRates } from "./multiplyRates";

/**
 * Add the bound of a force at a place, with its moment about the origin of the link, to what a link receives.
 *
 * @param lever The way from the origin of the link to the place.
 */
export function pushRates({ force, moment }: IWrenchRates, lever: IRates, push: IRates): IWrenchRates {
  return { force: addRates(force, push), moment: addRates(moment, multiplyRates(lever, push)) };
}
