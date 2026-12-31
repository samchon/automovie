import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { readSliding } from "../impact/readSliding";
import { SPARE } from "./SPARE";
import { preparePatch } from "./preparePatch";

/**
 * Enclose the additional braking of a supported ball, including every
 * intermediate load from zero to the given normal force per unit mass.
 * The rolling brake acts on translation and spin together. Pressure on
 * the disk adds a moment about its normal with mean arm 2a/3.
 */
export function prepareBrakeBound(
  response: AutoMoviePhysicsImpact.IResponse,
  rolling: number,
  mass: number,
  radius: number,
  share: number,
): (load: number) => { readonly speed: number; readonly spin: number } {
  const ratio = upperDiv(rolling, radius * (1 + share) * (1 - SPARE));
  const sliding = readSliding(response);
  const patch = sliding && (response.compliance !== null || response.pressed)
    ? preparePatch(response, radius) : null;
  return (load) => {
    const speed = upperProduct(ratio, load);
    const width = patch ? upperProduct(1 + SPARE, patch(upperProduct(mass, load), "upper")) : 0;
    const spin = upperDiv(upperProduct(2 * sliding, upperProduct(width, load)),
      3 * share * radius * radius * (1 - SPARE));
    return { speed, spin: upperSum(upperDiv(speed, radius), spin) };
  };
}
