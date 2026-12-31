import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperProduct } from "../clearance/upperProduct";
import { FRAME } from "./FRAME";
import { FRAME_RATES } from "./FRAME_RATES";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameLoad } from "./IFrameLoad";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameShares } from "./IFrameShares";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { IRates } from "./IRates";
import { boundSize } from "./boundSize";
import { boundSizeRates } from "./boundSizeRates";
import { boundTurned } from "./boundTurned";
import { chainFrameBound } from "./chainFrameBound";
import { listFrameSeconds } from "./listFrameSeconds";
import { loadRates } from "./loadRates";
import { multiplyRates } from "./multiplyRates";
import { prepareForceGap } from "./prepareForceGap";
import { readSize } from "./readSize";
import { scaleRates } from "./scaleRates";
import { stillRates } from "./stillRates";
import { sumWrenchRates } from "./sumWrenchRates";
import { turnVector } from "./turnVector";

/**
 * Prepare a force at a frame as it acts on one body, in the axes of another frame.
 *
 * @param body Place of the body in the request.
 */
export function prepareForceLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IForce,
  load: IFrameLoad,
  readPlace: IFrameReader,
  readAxes: IFrameReader,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): IInfluenceLaw {
  const { statement, during, size, force, moment, at, in: axes } = law;
  const { links: reached, add } = load;
  const place: Float64Array = new Float64Array(FRAME);
  const frame: Float64Array = new Float64Array(FRAME);
  const turned: IFrameBounder<IFrameRates> | null = chainFrameBound(axes, bodies, FRAME_RATES);
  const placed = chainFrameBound(at, bodies, FRAME_RATES);
  /** The load can be bounded even if its direction has no rate. */
  const prepareRates = (): IInfluenceLaw["rates"] => {
    const pushes: number = boundTurned(force, axes.type === "moves");
    const twists: number | null = moment && boundTurned(moment, axes.type === "moves");
    if (!placed) {
      if (force.x !== 0 || force.y !== 0 || force.z !== 0) return null;
      // No lever multiplies a pure couple. Each link can receive up to
      // the whole moment, even when the carrier changes discontinuously.
      return ({ from, to }) => {
        const rest = upperProduct(twists ?? 0, boundSize(size, from, to).greatest);
        return reached.map(() => ({ force: stillRates(0), moment: { ...stillRates(0), rest } }));
      };
    }
    return (time) => {
      const { from, to, begun, ended, links } = time;
      const share: IRates = turned?.turns
        ? multiplyRates(boundSizeRates(size, from, to), turned.read(from, to, links).turn)
        : { terms: [0, 0, 0, 0, 0, 0], rest: boundSize(size, from, to).greatest };
      const [first, last]: readonly Float64Array[] = [new Float64Array(FRAME), new Float64Array(FRAME)];
      readPlace(from, begun, first!);
      readPlace(to, ended, last!);
      return sumWrenchRates(reached, (sums) => loadRates(
        load,
        time,
        body,
        { from: first!, to: last!, rates: placed.read(from, to, links).place },
        scaleRates(share, pushes),
        twists === null ? null : scaleRates(share, twists),
        sums,
      ));
    };
  };
  const rates = prepareRates();
  const varies = prepareForceGap(law, load, readPlace, bodies, true);
  return {
    statement,
    during,
    links: reached,
    doubts: reached.map(() => 0),
    even: false,
    signs: null,

    inside: null,
    entry: null,
    parts: null,
    seconds: [size, at, axes].flatMap((curve) => listFrameSeconds(curve, during.start, during.end)),
    // The links of one body carry no more than all of it, and turning does not change its size.
    force: (from, to): number => upperProduct(boundTurned(force), boundSize(size, from, to).greatest),
    rates: placed && turned?.turns ? rates : null,
    varies: placed && turned ? varies : null,
    ...((!placed || !turned?.turns) && rates && varies && { enclosure: { rates, varies } }),
    act: (second, links, out): void => {
      const share: number = readSize(size, second);
      const shares: IFrameShares | null = readPlace(second, links, place);
      readAxes(second, links, frame);
      add(
        shares,
        links,
        place,
        turnVector(frame, force, share),
        moment ? turnVector(frame, moment, share) : [0, 0, 0],
        out,
      );
    },
  };
}
