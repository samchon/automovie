import { SPARE } from "../free-flight/SPARE";
import type { INumberRates } from "./INumberRates";
import type { IRates } from "./IRates";
import type { ISpanRates } from "./ISpanRates";
import { addNumberRates } from "./addNumberRates";
import { addRates } from "./addRates";
import { multiplyRates } from "./multiplyRates";
import { numberRates } from "./numberRates";
import { pickRates } from "./pickRates";
import { powerRates } from "./powerRates";
import { restRates } from "./restRates";
import { scaleRates } from "./scaleRates";
import { shareBelow } from "./shareBelow";
import { shareRates } from "./shareRates";
import { stillRates } from "./stillRates";

/**
 * Bound the share of a part of a solid below a plane, as {@link shareBelow} reads it.
 *
 * With the height `h`, the half height `s`, and its greater and lesser parts `M` and `m` the share is one of five laws: 0 from
 * `h = s` upward, `(s - h)² / 8mM` down to `h = M - m`, `1/2 - h / 2M` down to `m - M`, the mirrored square and 1. Each
 * is taken for all of the time with what it can differ from the others beyond its border, and the best one is kept.
 *
 * A depth `e` beyond the border differs from the line, and from 0, by no more than `e² / 8mM` and `e / 2M`.
 *
 * A part that is lower than the width `w` comes in as `1/2 - h / w` between 0 and 1 instead. That law and the others do not meet
 * where the part gets as high as the width. Above the plane they differ by at most `h / 2M - h / w` and by at most `1/2 - h / w`,
 * so by at most `1/2 - M / w` at any height, and below it alike.
 *
 * @param height Its middle above the plane.
 * @param width Metres over which it comes in at least, 0 for a part that lies level to come in at once.
 * @param seconds Length of the time.
 */
export function partRates(height: INumberRates, spans: ISpanRates, width: number, seconds: number): INumberRates {
  const { span, major }: ISpanRates = spans;
  /** Whether it may come in by each of both laws within the time. */
  const isHigh: boolean = width <= 2 * span.greatest * (1 + 4 * SPARE);
  const isLow: boolean = width > 0 && width > 2 * span.least * (1 - 4 * SPARE);
  /** What the other law may tell beside the one that is taken. */
  const apart: number = isHigh && isLow
    ? Math.min(1 / 2, Math.max(0, 1 / 2 - (Math.max(0, major.least) / width) * (1 - 4 * SPARE)))
    : 0;
  const laws: readonly IRates[] = [
    ...(isHigh ? [spreadRates(height, spans, seconds)] : []),
    ...(isLow ? [levelRates(height, width, seconds)] : []),
  ];
  const [first, ...others]: readonly IRates[] = laws.map((law) => restRates(law, apart));
  return shareRates(
    shareBelow(height.from, span.from, major.from, width),
    shareBelow(height.to, span.to, major.to, width),
    pickRates(seconds, first!, ...others),
    seconds,
  );
}

/** Bound the share of a part that comes in evenly over a width. */
function levelRates(height: INumberRates, width: number, seconds: number): IRates {
  const line: INumberRates = numberRates(
    1 / 2 - height.from / width,
    1 / 2 - height.to / width,
    addRates(stillRates(1 / 2), scaleRates(height.rates, 1 / width)),
    seconds,
  );
  return pickRates(
    seconds,
    restRates(line.rates, Math.max(-line.least, line.greatest - 1)),
    restRates(stillRates(0), Math.min(1, line.greatest)),
    restRates(stillRates(1), Math.min(1, 1 - line.least)),
  );
}

/** Bound the share of a part that comes in by its own height. */
function spreadRates(height: INumberRates, { span, major, minor, border }: ISpanRates, seconds: number): IRates {
  const [broad, thin]: readonly number[] = [Math.max(0, major.least), Math.max(0, minor.least)];
  /** Greatest difference of two neighboring laws at a depth beyond their border. */
  const curved = (depth: number): number => (depth <= 0 ? 0 : (depth / thin!) * (depth / broad!) / 8);
  const differ = (depth: number): number => (depth <= 0 ? 0 : Math.min(depth / (2 * broad!), curved(depth)));

  /** How deep its lowest and how high its highest place is, and how far its middle is above both ends of the line. */
  const deep: INumberRates = addNumberRates(span, height, -1, seconds);
  const high: INumberRates = addNumberRates(span, height, 1, seconds);
  const above: INumberRates = addNumberRates(height, border, -1, seconds);
  const beside: INumberRates = addNumberRates(height, border, 1, seconds);

  const inverse: IRates = powerRates(major.rates, broad!, -1);
  const square = ({ rates }: INumberRates): IRates => scaleRates(
    multiplyRates(multiplyRates(rates, rates), powerRates(multiplyRates(major.rates, minor.rates), broad! * thin!, -1)),
    1 / 8,
  );
  return pickRates(
    seconds,
    restRates(stillRates(0), Math.min(1, differ(deep.greatest))),
    restRates(stillRates(1), Math.min(1, differ(high.greatest))),
    restRates(
      addRates(stillRates(1 / 2), scaleRates(multiplyRates(height.rates, inverse), 1 / 2)),
      Math.max(differ(above.greatest), differ(-beside.least)),
    ),
    // Each square holds only where the other one is not reached.
    ...(beside.least >= 0
      ? [restRates(square(deep), Math.max(curved(-deep.least), curved(-above.least)))]
      : []),
    ...(above.greatest <= 0
      ? [restRates(addRates(stillRates(1), square(high)), Math.max(curved(-high.least), curved(beside.greatest)))]
      : []),
  );
}
