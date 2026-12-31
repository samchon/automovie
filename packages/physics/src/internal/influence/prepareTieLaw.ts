import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_RATES } from "./FRAME_RATES";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameLoad } from "./IFrameLoad";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceBound } from "./IInfluenceBound";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { IRates } from "./IRates";
import type { ITieWay } from "./ITieWay";
import { addRates } from "./addRates";
import { boundSize } from "./boundSize";
import { boundSizeRates } from "./boundSizeRates";
import { boundTiePull } from "./boundTiePull";
import { chainFrameBound } from "./chainFrameBound";
import { listFrameSeconds } from "./listFrameSeconds";
import { loadRates } from "./loadRates";
import { multiplyRates } from "./multiplyRates";
import { prepareFrameBound } from "./prepareFrameBound";
import { prepareFrameLoad } from "./prepareFrameLoad";
import { prepareTieGap } from "./prepareTieGap";
import { readTieWay } from "./readTieWay";
import { stillRates } from "./stillRates";
import { sumWrenchRates } from "./sumWrenchRates";
import { tieRates } from "./tieRates";

/**
 * Prepare a tie as it pulls at the points that lie on one body.
 *
 * The pull is the same in all parts. A point in between is pressed by the change of
 * direction there, so the forces of all points add up to nothing.
 *
 * @param body Place of the body in the request.
 */
export function prepareTieLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  readers: readonly IFrameReader[],
): IInfluenceLaw {
  const frames: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [
    law.a,
    ...law.over,
    law.b,
  ];
  const own: readonly (readonly [point: number, load: IFrameLoad])[] = frames.flatMap(
    (frame, point) => {
      const load: IFrameLoad = prepareFrameLoad(frame, bodies, body);
      return load.links.length > 0 ? [[point, load]] : [];
    },
  );
  const read = (second: number, links: readonly Float64Array[]): ITieWay => readTieWay(
    law,
    readers,
    second,
    links,
  );
  const reached: readonly number[] = [
    ...new Set(own.flatMap(([, load]) => load.links)),
  ];
  /** Bound the pull without the size of the law, where the speed of every point has a bound. */
  const prepareBound = (): IInfluenceBound | null => {
    const bounders: IFrameBounder[] = [];
    for (const frame of frames) {
      const bounder: IFrameBounder | null = prepareFrameBound(frame, bodies);
      if (bounder === null) return null;
      bounders.push(bounder);
    }
    return (from, to, links, bounds) => boundTiePull(
      law,
      read(from, links).points,
      bounders.map((bounder) => bounder.read(from, to, bounds)),
      from,
      to,
    );
  };
  /** Bound the rates where every point has some. */
  const prepareRates = (): IInfluenceLaw["rates"] => {
    const bounders: IFrameBounder<IFrameRates>[] = [];
    for (const frame of frames) {
      const bounder: IFrameBounder<IFrameRates> | null = chainFrameBound(frame, bodies, FRAME_RATES);
      if (bounder === null) return null;
      bounders.push(bounder);
    }
    return (time) => {
      const { from, to, begun, ended, links } = time;
      const first: ITieWay = read(from, begun);
      const last: ITieWay = read(to, ended);
      const places: readonly IRates[] = bounders.map((bounder) => bounder.read(from, to, links).place);
      const { pull, directions } = tieRates(law, first, last, places, from, to);
      const force: IRates = multiplyRates(pull, boundSizeRates(law.size, from, to));
      return sumWrenchRates(reached, (sums) => {
        for (const [point, load] of own)
          loadRates(
            load,
            time,
            body,
            { from: first.points[point]!, to: last.points[point]!, rates: places[point]! },
            multiplyRates(
              force,
              addRates(directions[point - 1] ?? stillRates(0), directions[point] ?? stillRates(0)),
            ),
            null,
            sums,
          );
      });
    };
  };
  const strained: IInfluenceBound | null = prepareBound();
  const gap: ReturnType<typeof prepareTieGap> = prepareTieGap(law, body, bodies, own, read);
  /** What of each point the body carries: all, nothing or some share. */
  const carried: readonly ("all" | "none" | "some")[] = frames.map((frame, point) => {
    if (!own.some(([one]) => one === point)) return "none";
    return frame.type === "link" ? "all" : "some";
  });
  /**
   * How often the pull counts at most. A part of the tie between two points pulls at the body by the difference of the
   * shares that it carries of both, which is nothing where it carries all of both.
   */
  const counts: number = carried.reduce(
    (sum, share, point) => (point > 0 && (share === "some" || share !== carried[point - 1]) ? sum + 1 : sum),
    0,
  );
  /** That with the rounding of what cancels at the points. */
  const times: number = upperSum(counts, 16 * SPARE * frames.length);
  return {
    statement: law.statement,
    during: law.during,
    links: reached,
    doubts: reached.map(() => 0),
    even: false,

    inside: null,
    entry: null,
    seconds: [law.size, law.length, ...frames].flatMap((curve) => listFrameSeconds(curve, law.during.start, law.during.end)),
    // A taut tie stops to pull where its damping takes the whole strain.
    signs: (second, links): readonly number[] => {
      const { excess, tension } = read(second, links);
      return law.damping > 0 ? [excess, excess > 0 ? tension : 1] : [excess];
    },
    rates: prepareRates(),
    varies: gap?.varies ?? null,
    parts: law.breaks === null
      ? null
      : {
          most: law.breaks,
          range: gap?.range ?? null,
          pull: (second, links): number => read(second, links).pull,
          // A size below 0 makes no pull at which it parts.
          bound: strained && ((from, to, links, bounds): number =>
            upperProduct(strained(from, to, links, bounds), Math.max(0, boundSize(law.size, from, to).most)) * (1 + SPARE)),
        },
    // Such a size still pushes with what the strain gives.
    force: strained && ((from, to, links, bounds): number =>
      upperProduct(upperProduct(times, strained(from, to, links, bounds)), boundSize(law.size, from, to).greatest) * (1 + SPARE)),
    act: (second, links, out): void => {
      const { pull, points, shares, directions } = read(second, links);
      if (pull === 0) return;
      for (const [point, load] of own) {
        const force: readonly number[] = [0, 1, 2].map((axis) => {
          const next: number = point + 1 < points.length
            ? directions[3 * point + axis]
            : 0;
          const last: number = point > 0 ? directions[3 * point - 3 + axis] : 0;
          return pull * (next - last);
        });
        load.add(shares[point], links, points[point], force, [0, 0, 0], out);
      }
    },
  };
}
