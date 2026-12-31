import type { IAutoMovieRigFlow, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { SPARE } from "../free-flight/SPARE";
import { DRAG } from "./DRAG";
import { FRAME } from "./FRAME";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidPull } from "./IFluidPull";
import type { IFluidRival } from "./IFluidRival";
import type { IFrameRates } from "./IFrameRates";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { ILengthRates } from "./ILengthRates";
import type { INumberRates } from "./INumberRates";
import type { IRateTime } from "./IRateTime";
import type { IRates } from "./IRates";
import type { ISoakRates } from "./ISoakRates";
import type { IStreamShare } from "./IStreamShare";
import type { IWrenchRates } from "./IWrenchRates";
import { SETTLES } from "./SETTLES";
import { aboveRates } from "./aboveRates";
import { actsAt } from "./actsAt";
import { addNumberRates } from "./addNumberRates";
import { addRates } from "./addRates";
import { boundLength } from "./boundLength";
import { boundSizeRates } from "./boundSizeRates";
import { boundTurned } from "./boundTurned";
import { lengthRates } from "./lengthRates";
import { multiplyRates } from "./multiplyRates";
import { numberRates } from "./numberRates";
import { pickRates } from "./pickRates";
import { powerRates } from "./powerRates";
import { preparePullRates } from "./preparePullRates";
import { prepareSoakRates } from "./prepareSoakRates";
import { pushRates } from "./pushRates";
import { rateOfRates } from "./rateOfRates";
import { readSpeed } from "./readSpeed";
import { readStream } from "./readStream";
import { restRates } from "./restRates";
import { scaleRates } from "./scaleRates";
import { shareRates } from "./shareRates";
import { sizeTimes } from "./sizeTimes";
import { stillRates } from "./stillRates";
import { streamRates } from "./streamRates";
import { sumWrenchRates } from "./sumWrenchRates";
import { turnVector } from "./turnVector";

/**
 * Prepare how fast what a fluid does to the links of a body can change.
 *
 * It follows the law part by part: the weight of what each solid displaces, the damping while it breaks the surface, the push of
 * the stream, the lift of a spin and the drag of the turn.
 *
 * @param body Place of the body in the request.
 * @param solids The solids of the body that the fluid reaches.
 * @param reached Their links, each once.
 * @param rivals The fluids that fill their places before this one.
 * @param until End of the time that is asked.
 * @param balls The radius of the ball as which a centre pulls each part that is borne by itself, metres. A solid without one is
 *   pulled at a point.
 * @param vary The factor of its mean stream, or `null` for 1.
 * @param width Metres of depth over which a face that lies level comes in at least.
 * @returns The bound, or `null` where nothing tells how fast something goes that the law reads.
 */
export function prepareFluidRates(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  solids: readonly IFlowSolid[],
  reached: readonly number[],
  own: ReturnType<typeof prepareSoakRates>,
  rivals: readonly IFluidRival[],
  until: number,
  gravity: IAutoMovieVector3,
  pulls: readonly IFluidPull[],
  balls: ReadonlyMap<IFlowSolid, number>,
  vary: IStreamShare | null,
  width: number,
): IInfluenceLaw["rates"] {
  const { size, flow, density, viscosity, bounded, shear } = law;
  const stream: number = boundTurned(flow);
  const others = rivals.map(({ during, solids: taken, bounded: ends, frame, curve, surface: border }) => ({
    during,
    taken,
    ends,
    rates: ends && frame ? prepareSoakRates(frame, curve, border, true, body, bodies, width) : null,
  }));
  const pull: ReturnType<typeof preparePullRates> = preparePullRates(gravity, pulls, until, bodies);
  if (own === null || pull === null || others.some(({ ends, rates }) => ends && rates === null)) return null;

  return (time) => {
    const { from, to, seconds, begun, ended, links }: IRateTime = time;
    const { water, soak } = own(time);
    const weigh: ReturnType<typeof pull> = pull(time);
    const swells: IRates = boundSizeRates(size, from, to);
    const before = others
      .filter(({ during }) => actsAt(during, from, until))
      .map(({ taken, rates }) => ({ taken, soak: rates && rates(time).soak }));
    return sumWrenchRates(reached, (sums) => {
      for (const solid of solids) {
        const { link, volume } = solid;
        const lies: ISoakRates = soak(solid);
        if (lies.wet.greatest === 0) continue;
        const left: ReturnType<typeof leave> = leave(solid, lies.wet);
        if (left === null) continue;
        const known: IAutoMovieRigFlow = bodies[body]!.links[link]!.flow ?? {};
        const moved: IFrameRates = links(body, link);
        let sum: IWrenchRates = sums.get(link)!;
        const bears: number = density * volume;
        const ball: number = balls.get(solid) ?? 0;
        if (bears > 0 && !bounded) {
          const { place, lever } = lies.middle;
          sum = pushRates(
            sum,
            lever,
            scaleRates(multiplyRates(left.share, weigh(link, place, ball).vector), bears),
          );
        }
        if (bears > 0)
          for (const part of lies.parts)
            sum = pushRates(sum, part.lever, bearPart(part, lies.wet, left.ratio, weigh(link, part.place, ball), link, known, bears));
        sums.set(link, pushSolid(solid, lies.middle, left.share, moved, known, sum));
      }
    });

    /** Bound the share of a solid that this fluid has, and that over what lies in it. `null` where others leave nothing. */
    function leave(solid: IFlowSolid, wet: INumberRates): { readonly share: IRates; readonly ratio: IRates } | null {
      const taken = before.filter((one) => one.taken.has(solid));
      if (taken.some((one) => one.soak === null)) return null;
      if (taken.length === 0) return { share: wet.rates, ratio: stillRates(1) };
      const free: INumberRates = taken.reduce(
        (all, one) => addNumberRates(all, one.soak!(solid).wet, -1, seconds),
        numberRates(1, 1, stillRates(1), seconds),
      );
      const rest: INumberRates = shareRates(
        Math.max(0, free.from),
        Math.max(0, free.to),
        aboveRates(free, seconds),
        seconds,
      );
      /** What they leave above what lies in this one. It has the lesser of both. */
      const beyond: INumberRates = addNumberRates(rest, wet, -1, seconds);
      return {
        share: pickRates(seconds, restRates(wet.rates, -beyond.least), restRates(rest.rates, beyond.greatest)),
        ratio: pickRates(
          seconds,
          restRates(stillRates(1), beyond.least < 0 ? 1 : 0),
          restRates(
            multiplyRates(rest.rates, powerRates(wet.rates, wet.least, -1)),
            beyond.greatest <= 0 ? 0 : beyond.greatest / wet.least,
          ),
        ),
      };
    }

    /** Bound what bears one part of a solid, with the damping while the solid breaks the surface. */
    function bearPart(
      { place, share, span, water: met }: ISoakRates.IPart,
      wet: INumberRates,
      ratio: IRates,
      weight: ILengthRates,
      link: number,
      known: IAutoMovieRigFlow,
      bears: number,
    ): IRates {
      const settles: number = 4 * (known.settles ?? SETTLES);
      const dry: IRates = {
        terms: [(1 - wet.least + wet.rates.rest) * (1 + SPARE), ...wet.rates.terms.slice(1)],
        rest: wet.rates.rest,
      };
      /** What is left of the damping is `4 settles (1 - wet) (wet |weight| / span)^1/2`. It bends where the solid leaves. */
      const brake: IRates = pickRates(
        seconds,
        scaleRates(
          multiplyRates(
            multiplyRates(powerRates(wet.rates, wet.least, 1 / 2), dry),
            multiplyRates(
              powerRates(weight.square, weight.least * weight.least, 1 / 4),
              powerRates(span.rates, Math.max(0, span.least), -1 / 2),
            ),
          ),
          settles,
        ),
        restRates(
          stillRates(0),
          sizeTimes(settles * (1 - wet.least), wet.greatest * weight.greatest > 0
            ? Math.sqrt((wet.greatest * weight.greatest) / Math.max(0, span.least))
            : 0),
        ),
      );
      const sinks: IRates = boundLength(
        relative(readSpeed(frameOf(begun, link), place.from), readSpeed(met.planes[0], place.from)),
        relative(readSpeed(frameOf(ended, link), place.to), readSpeed(met.planes[1], place.to)),
        addRates(rateOfRates(place.goes), met.speed),
        seconds,
      ).vector;
      return scaleRates(
        multiplyRates(
          multiplyRates(ratio, share.rates),
          addRates(
            weight.vector,
            multiplyRates(brake, multiplyRates(multiplyRates(met.normal, met.normal), sinks)),
          ),
        ),
        bears / 8,
      );
    }

    /** Add the push of the stream on a solid, the lift of its spin and the drag of its turn. */
    function pushSolid(
      { link, axes, shown, volume }: IFlowSolid,
      { place, lever, water: met }: ISoakRates.IPoint,
      share: IRates,
      moved: IFrameRates,
      { drag, lift }: IAutoMovieRigFlow,
      sum: IWrenchRates,
    ): IWrenchRates {
      const streams: IRates = stream === 0
        ? met.speed
        : addRates(met.speed, scaleRates(
            multiplyRates(
              multiplyRates(swells, water.turn),
              vary === null ? stillRates(1) : streamRates(shear, vary, met, seconds),
            ),
            stream,
          ));
      const [first, last]: readonly Float64Array[] = [frameOf(begun, link), frameOf(ended, link)];
      const [passed, passes]: readonly (readonly number[])[] = [
        relative(
          readSpeed(first!, place.from),
          readStream(law, vary, from, water.carriers[0], met.planes[0], place.from),
        ),
        relative(
          readSpeed(last!, place.to),
          readStream(law, vary, to, water.carriers[1], met.planes[1], place.to),
        ),
      ];
      const passing: IRates = boundLength(passed!, passes!, addRates(rateOfRates(place.goes), streams), seconds).vector;
      const shows = (frame: Float64Array, speed: readonly number[]): readonly number[] => axes.map((axis, k) => {
        const [x, y, z] = turnVector(frame, axis, shown[k]!);
        return x * speed[0]! + y * speed[1]! + z * speed[2]!;
      });
      const through: IRates = lengthRates(
        boundLength(
          shows(first!, passed!),
          shows(last!, passes!),
          scaleRates(multiplyRates(moved.turn, passing), Math.max(...shown)),
          seconds,
        ),
        seconds,
        time.chord,
      );
      const wide: number = 2 * Math.sqrt((shown[0] + shown[1] + shown[2]) / (3 * Math.PI)) * (1 + SPARE);
      const spin: IRates = addRates(multiplyRates(rateOfRates(moved.turn), moved.turn), water.spin);
      const push: IRates = addRates(
        addRates(
          scaleRates(multiplyRates(through, passing), 0.5 * density * Math.abs(drag ?? DRAG)),
          scaleRates(passing, 3 * Math.PI * viscosity * wide),
        ),
        scaleRates(multiplyRates(spin, passing), density * volume * Math.abs(lift ?? 0)),
      );
      const pushed: IWrenchRates = pushRates(sum, lever, multiplyRates(share, push));
      return {
        ...pushed,
        moment: addRates(
          pushed.moment,
          scaleRates(multiplyRates(share, spin), Math.PI * viscosity * wide * wide * wide),
        ),
      };
    }
  };

  function frameOf(frames: readonly Float64Array[], link: number): Float64Array {
    return frames[body]!.subarray(FRAME * link, FRAME * (link + 1));
  }
}

function relative([x, y, z]: readonly number[], [u, v, w]: readonly number[]): readonly number[] {
  return [x! - u!, y! - v!, z! - w!];
}
