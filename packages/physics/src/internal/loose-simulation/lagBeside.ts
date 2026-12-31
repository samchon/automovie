import { turnInto } from "../influence/turnInto";
import type { ILooseBeside } from "./ILooseBeside";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseInroad } from "./ILooseInroad";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLagged } from "./ILooseLagged";
import type { ILoosePair } from "./ILoosePair";
import type { ILoosePointSide } from "./ILoosePointSide";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStop } from "./ILooseStop";
import { courseOfLag } from "./courseOfLag";
import { findInroad } from "./findInroad";
import { hangThirds } from "./hangThirds";
import { lagFrame } from "./lagFrame";
import { readMover } from "./readMover";
import { readSpeed } from "./readSpeed";
import { swingLag } from "./swingLag";

/**
 * Let everything follow what carries it over one frame beside solids, so that no point goes through one between its ends.
 *
 * Where a point goes through a solid within the frame, the frame ends where it touches it. The point loses the speed with
 * which it goes in, as in an impact without a rebound, and stays on the side from which it came up to the end of the frame.
 * What only dips into a solid and is out of it at the end stays so, and the frame tells how deep.
 * What is still not proved behind a fixed number of such ends is told.
 *
 * @param pairs The points with the solids that they meet.
 * @param hung Where all points would hang at the begin, the thirds and the end.
 * @param known Where points lie beside their solids at the begin, as far as it is read already.
 * @param swung Where all points come over the whole frame without solids, where that is computed already.
 * @param prove Told of each part into which it is cut, with where all points hang there. The whole frame is proved already.
 * @returns The frame, or its parts, and where points lie beside their solids at its end.
 */
export function lagBeside(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  pairs: readonly ILoosePair[],
  from: ILooseState,
  start: number,
  end: number,
  hung: ReturnType<typeof hangThirds>,
  known: ReadonlyMap<number, ILoosePointSide>,
  swung?: ILooseLagged,
  prove?: (state: ILooseState, start: number, end: number, hung: ReturnType<typeof hangThirds>) => void,
): {
  readonly frames: readonly ILooseFrame[];
  readonly sides: ReadonlyMap<number, ILoosePointSide>;
} {
  const length: number = end - start;
  const width: number = length / FINEST;
  const frames: ILooseFrame[] = [];
  const stops: Map<number, ILooseStop> = new Map();
  let [state, begin]: [ILooseState, number] = [from, start];
  let sides: ReadonlyMap<number, ILoosePointSide> = known;
  let thirds: ReturnType<typeof hangThirds> = hung;
  for (let turn: number = 0;; ++turn) {
    if (turn > 0) one.work?.debit("operations");
    const jumps: Pick<ILooseFrame, "jumps"> = turn > 0 ? { jumps: true } : {};
    const beside: ILooseBeside = { stops, within: length, sides: new Map() };
    const way: ILooseLagged = (turn === 0 ? swung : undefined) ??
      swingLag(one, span, lag, state, begin, end, courseOfLag(end - begin, thirds));
    const whole: ILooseFrame = lagFrame(one, span, lag, pairs, state, begin, end, way, beside);
    const { inroad, depth, begun: laid, ended } = findInroad(
      one, pairs, state, whole.state, begin, end, width, { begun: sides, ended: beside.sides },
    );
    if (inroad === null || turn === MOST_ENDS || end - begin <= 2 * width) {
      if (inroad !== null) tellInroad(one, inroad);
      if (turn > 0) prove?.(state, begin, end, thirds);
      frames.push({ ...whole, ...jumps, depth: Math.max(whole.depth, depth) });
      return { frames, sides: ended };
    }
    // A speed jumps between two parts, so each of them has a length.
    one.work?.debit("operations");
    const stop: number = Math.max(inroad.second, begin + width);
    const parts: ReturnType<typeof hangThirds> = hangThirds(one, lag, span.base, begin, stop, thirds[0]);
    const short: ILooseBeside = { ...beside, sides: new Map() };
    const part: ILooseFrame = lagFrame(
      one, span, lag, pairs, state, begin, stop,
      swingLag(one, span, lag, state, begin, stop, courseOfLag(stop - begin, parts)), short,
    );
    // The way up to there is near that of the whole frame, but it is another one.
    const own = findInroad(one, pairs, state, part.state, begin, stop, width, { begun: laid, ended: short.sides });
    if (own.inroad !== null) tellInroad(one, own.inroad);
    prove?.(state, begin, stop, parts);
    frames.push({ ...part, ...jumps, depth: Math.max(part.depth, own.depth) });
    state = stopPoints(one, part.state, inroad, stop, stops);
    // Only the speeds of points change there, so what is read of their places still holds.
    [begin, sides] = [stop, own.ended];
    thirds = hangThirds(one, lag, span.base, stop, end, parts[3], thirds[3]);
  }
}

/**
 * Take from points the speed with which they go into their solids, and keep the side on which they are.
 *
 * @param stops The sides by the number of the pair. New ones are added.
 */
function stopPoints(
  { movers, carriers }: ILooseCase,
  state: ILooseState,
  { pairs }: ILooseInroad,
  second: number,
  stops: Map<number, ILooseStop>,
): ILooseState {
  const { places } = state;
  const speeds: Float64Array = state.speeds.slice();
  for (const { pair: { item, solid, slot }, normal } of pairs) {
    const frame: Float64Array = readMover(movers[carriers[solid]!]!, null, second, "right");
    const place: Float64Array = places.subarray(3 * item, 3 * item + 3);
    const at: readonly number[] = turnInto(frame, 0, place[0]! - frame[0]!, place[1]! - frame[1]!, place[2]! - frame[2]!);
    if (!stops.has(slot))
      stops.set(slot, { normal, offset: normal[0] * at[0]! + normal[1] * at[1]! + normal[2] * at[2]! });
    const [x, y, z]: readonly number[] = [0, 1, 2].map((row) =>
      frame[3 + 3 * row]! * normal[0] + frame[4 + 3 * row]! * normal[1] + frame[5 + 3 * row]! * normal[2],
    );
    const [u, v, w]: readonly number[] = readSpeed(frame, place);
    const goes: number = x! * (speeds[3 * item]! - u!) + y! * (speeds[3 * item + 1]! - v!) + z! * (speeds[3 * item + 2]! - w!);
    if (goes >= 0) continue;
    speeds[3 * item]! -= goes * x!;
    speeds[3 * item + 1]! -= goes * y!;
    speeds[3 * item + 2]! -= goes * z!;
  }
  return { ...state, speeds, past: speeds };
}

/** Tell once for each part and solid that a point may go through between two pictures. */
function tellInroad({ report, solids, matters }: ILooseCase, { second, pairs }: ILooseInroad): void {
  for (const { pair: { cord, solid } } of pairs) {
    if (!report.once(`lag/inroad/${cord}/${solid}`)) continue;
    const { part: { body, loose } } = matters[cord]!;
    const { part: other } = solids[solid]!;
    report.tell(
      "undecided",
      [body, loose!, second],
      "points that are proved not to go through the solids beside them",
      `Behind second ${second} it is not proved that no point of loose part ${loose} of body ${body} goes through link ${other.link} of body ${other.body} between two pictures.`,
      "Leave more room between both, or let the part be simulated.",
      [],
      "warning",
    );
  }
}

/** Share of a frame below which its parts are not made shorter. */
const FINEST: number = 256;

/** Most ends that points going through solids give one frame. */
const MOST_ENDS: number = 8;
