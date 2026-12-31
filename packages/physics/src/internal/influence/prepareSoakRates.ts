import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_BLUR } from "./FRAME_BLUR";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidSurface } from "./IFluidSurface";
import type { IFrameRates } from "./IFrameRates";
import type { INumberRates } from "./INumberRates";
import type { IRateTime } from "./IRateTime";
import type { IRates } from "./IRates";
import type { ISoakRates } from "./ISoakRates";
import type { ISpanRates } from "./ISpanRates";
import type { IWaterRates } from "./IWaterRates";
import { aboveRates } from "./aboveRates";
import { addNumberRates } from "./addNumberRates";
import { addRates } from "./addRates";
import { inFluidOutline } from "./inFluidOutline";
import { listFlowParts } from "./listFlowParts";
import { multiplyRates } from "./multiplyRates";
import { numberRates } from "./numberRates";
import { partRates } from "./partRates";
import { prepareShoreDistance } from "./prepareShoreDistance";
import { prepareWaterRates } from "./prepareWaterRates";
import { rangeBetween } from "./rangeBetween";
import { readPoint } from "./readPoint";
import { restRates } from "./restRates";
import { scaleRates } from "./scaleRates";
import { shareRates } from "./shareRates";
import { spanRates } from "./spanRates";
import { stillRates } from "./stillRates";
import { turnVector } from "./turnVector";

/**
 * Prepare how fast it can change how a solid of a body lies in a fluid, by the eight parts that the law reads.
 *
 * @param frame The stated frame of the surface.
 * @param level The curve by which the surface goes up in that frame, or `null`.
 * @param isBounded Whether the fluid ends at its surface.
 * @param body Place of the body in the request.
 * @param width Metres over which a part comes in at least, 0 for a part that lies level to come in at once.
 * @returns The bound, or `null` where nothing tells how fast the surface goes or how steep its waves are.
 */
export function prepareSoakRates(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  level: IAutoMovieStagedCurve | null,
  surface: IFluidSurface,
  isBounded: boolean,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  width: number,
): ((time: IRateTime) => { readonly water: IWaterRates; readonly soak: (solid: IFlowSolid) => ISoakRates }) | null {
  const prepared: ReturnType<typeof prepareWaterRates> = prepareWaterRates(frame, level, surface, bodies);
  if (prepared === null) return null;
  const { volume, wave }: IFluidSurface = surface;
  const bed: number | undefined = volume?.bedY;
  const shore: ReturnType<typeof prepareShoreDistance> = prepareShoreDistance(volume);
  return (time) => {
    const { seconds, begun, ended, links }: IRateTime = time;
    const water: IWaterRates = prepared(time);
    return { water, soak };

    function soak(solid: IFlowSolid): ISoakRates {
      const { link, centre, axes, half }: IFlowSolid = solid;
      const own: IFrameRates = links(body, link);
      const [first, last]: readonly Float64Array[] = [begun, ended].map((frames) =>
        frames[body]!.subarray(FRAME * link, FRAME * (link + 1)),
      );
      const points: readonly Omit<ISoakRates.IPoint, "water">[] = [
        centre,
        ...(isBounded ? listFlowParts(solid) : []),
      ].map((spot) => {
        const lever: IRates = scaleRates(own.turn, upperHypot3(spot.x, spot.y, spot.z));
        return {
          lever,
          place: { from: readPoint(first!, 0, spot), to: readPoint(last!, 0, spot), goes: addRates(own.place, lever) },
        };
      });
      const met: readonly IWaterRates.IMeeting[] = water.meet(points.map(({ place }) => place));
      const [middle, ...cells]: readonly ISoakRates.IPoint[] = points.map((point, index) => ({
        ...point,
        water: met[index]!,
      }));
      if (!isBounded) return { wet: shareRates(1, 1, stillRates(1), seconds), middle: middle!, parts: [] };

      const sides = axes.map((axis, k) => ({
        from: turnVector(first!, axis, half[k]! / 2),
        to: turnVector(last!, axis, half[k]! / 2),
        turn: scaleRates(own.turn, half[k]! / 2),
      }));
      /** Bound how high a part reaches along a normal that is read at both ends. */
      const reach = (normal: IRates, from: readonly number[], to: readonly number[]): ISpanRates => spanRates(
        sides.map((side) => numberRates(dot(side.from, from), dot(side.to, to), multiplyRates(side.turn, normal), seconds)),
        seconds,
      );
      const along = ({ planes, normal }: IWaterRates.IMeeting): ISpanRates =>
        reach(normal, upOf(planes[0]), upOf(planes[1]));
      // All parts are turned alike, and only waves have another normal at each of them.
      const plain: ISpanRates | null = wave === null ? along(middle!.water) : null;
      const upright: ISpanRates | null = bed === undefined ? null : reach(stillRates(1), [0, 1, 0], [0, 1, 0]);
      const radius: number = wave && width === 0 ? upperHypot3(half[0], half[1], half[2]) / 2 : 0;
      const parts: readonly ISoakRates.IPart[] = cells.map((cell) => {
        const { place, water: at } = cell;
        const spans: ISpanRates = plain ?? along(at);
        // The lowest corner can change. Each fixed corner projects onto
        // the normal with a lever of one half diagonal, and its two ends
        // lie below the respective maxima of all eight projections.
        if (wave && width === 0) {
          const { span } = spans;
          const deep = rangeBetween(
            span.from - at.height.from,
            span.to - at.height.to,
            addRates(scaleRates(multiplyRates(own.turn, at.normal), radius), at.height.rates),
            seconds,
          );
          if (deep.greatest <= 0)
            return { ...cell, share: shareRates(0, 0, stillRates(0), seconds), span };
        }
        let share: INumberRates = partRates(at.height, spans, width, seconds);
        if (upright !== null) {
          const { from, to, goes } = place;
          // The bed takes what of the part lies below it.
          const wet: INumberRates = addNumberRates(
            share,
            partRates(numberRates(from[1]! - bed!, to[1]! - bed!, goes, seconds), upright, 0, seconds),
            -1,
            seconds,
          );
          share = shareRates(Math.max(0, wet.from), Math.max(0, wet.to), aboveRates(wet, seconds), seconds);
        }
        return { ...cell, share: hold(share, cell), span: spans.span };
      });
      const sum = (read: (share: INumberRates) => number): number =>
        parts.reduce((all, { share }) => all + read(share), 0) / parts.length;
      return {
        wet: shareRates(
          sum(({ from }) => from),
          sum(({ to }) => to),
          scaleRates(parts.reduce((all, { share }) => addRates(all, share.rates), stillRates(0)), 1 / parts.length),
          seconds,
        ),
        middle: middle!,
        parts,
      };
    }

    /** Leave a part its share only within the shore. One that may pass the shore has it or has nothing. */
    function hold(share: INumberRates, { place: { from, to, goes }, water: { local } }: ISoakRates.IPoint): INumberRates {
      if (shore === null) return share;
      const [[x, y, z], [u, v, w]]: readonly (readonly number[])[] = [from, to];
      const [first, last]: IWaterRates["carriers"] = water.carriers;
      const isBegun: boolean = inFluidOutline(volume!, first, x!, y!, z!);
      const way: number = (seconds * local.terms[1]! + 2 * local.rest) * (1 + SPARE) +
        (4 * FRAME_BLUR + SPARE) * (goes.terms[0]! + local.terms[0]!);
      if (shore(first, from) * (1 - SPARE) > way) return isBegun ? share : shareRates(0, 0, stillRates(0), seconds);
      return shareRates(
        isBegun ? share.from : 0,
        inFluidOutline(volume!, last, u!, v!, w!) ? share.to : 0,
        restRates(stillRates(0), share.greatest),
        seconds,
      );
    }
  };
}

/** Read the Y axis of a frame. */
function upOf(frame: Float64Array): readonly number[] {
  return [frame[4]!, frame[7]!, frame[10]!];
}

function dot([x, y, z]: readonly number[], [u, v, w]: readonly number[]): number {
  return x! * u! + y! * v! + z! * w!;
}
