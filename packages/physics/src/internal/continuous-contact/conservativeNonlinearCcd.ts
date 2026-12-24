import type { IConservativeNonlinearCcdProps } from "./IConservativeNonlinearCcdProps";
import type { IConservativeNonlinearCcdResult } from "./IConservativeNonlinearCcdResult";

/**
 * Conservative piecewise-linear continuous collision detection over a curved
 * trajectory `[0, tmax]` with zero false negatives and certified `undecided`
 * exhaustion reporting.
 *
 * Adapted from `ipc-sim/ipc-toolkit@e1b30134a6`
 * `src/ipc/ccd/nonlinear_ccd.cpp:88-188` (MIT License).
 */
export function conservativeNonlinearCcd(
  props: IConservativeNonlinearCcdProps,
): IConservativeNonlinearCcdResult {
  const minDistance: number = props.minDistance ?? 0;
  const tmax: number = props.tmax ?? 1;
  const conservativeRescaling: number = props.conservativeRescaling ??
    DEFAULT_CONSERVATIVE_RESCALING;
  const maxSubdivisions: number = props.maxSubdivisions ??
    DEFAULT_MAX_SUBDIVISIONS;
  const filmSecondOffset: number = props.filmSecondOffset ?? 0;

  if (tmax <= 0) return { status: "clear", subdivisions: 0 };

  const distanceT0: number = props.distance(0);
  if (distanceT0 <= minDistance) {
    return { status: "hit", toi: 0, subdivisions: 0 };
  }

  // Keep (1 - conservativeRescaling) of the initial gap above minDistance so
  // each linear piece has positive slack to absorb chord linearization error.
  const targetDistance: number =
    minDistance + (1 - conservativeRescaling) * (distanceT0 - minDistance);

  let ti0: number = 0;
  const stack: number[] = [tmax];
  let subdivisions: number = 1;

  while (stack.length > 0) {
    const ti1: number = stack[stack.length - 1]!;
    const distanceTi0: number = props.distance(ti0);
    if (distanceTi0 <= minDistance) {
      return { status: "hit", toi: ti0, subdivisions };
    }

    const chordDeviation: number = props.maxDeviation(ti0, ti1);
    const slackCap: number = Math.min(
      (1 - conservativeRescaling) * Math.max(0, distanceTi0 - targetDistance),
      LINEARIZATION_SLACK_CAP,
    );

    if (chordDeviation >= slackCap) {
      const mid: number = ti0 + (ti1 - ti0) * 0.5;
      if (subdivisions >= maxSubdivisions || mid <= ti0 || mid >= ti1) {
        return {
          status: "undecided",
          subdivisions,
          verdict: {
            type: "undecided",
            representation: "proxy",
            reason: `Nonlinear CCD exhausted ${maxSubdivisions} subdivisions on [${ti0}, ${ti1}] with chord deviation ${chordDeviation} m.`,
            termination: "exhausted",
            witness: {
              filmSecond: filmSecondOffset + ti0,
              task: "conservativeNonlinearCcd",
              measured: chordDeviation,
              bound: slackCap,
              unit: "m",
              signedSlack: slackCap - chordDeviation,
              iterations: subdivisions,
            },
          },
        };
      }
      stack.push(mid);
      ++subdivisions;
      continue;
    }

    const inflatedMinDistance: number = chordDeviation + targetDistance;
    const localToi: number | null = props.linearCcd(
      ti0,
      ti1,
      inflatedMinDistance,
      ti0 === 0,
    );

    if (localToi !== null) {
      const globalToi: number = (ti1 - ti0) * localToi + ti0;
      if (globalToi === 0) {
        // Linearization inflation swallowed initial slack at t = 0: split
        // the leading piece so the chord error shrinks below initial gap.
        const mid: number = ti0 + (ti1 - ti0) * 0.5;
        if (subdivisions >= maxSubdivisions || mid <= ti0 || mid >= ti1) {
          return {
            status: "undecided",
            subdivisions,
            verdict: {
              type: "undecided",
              representation: "proxy",
              reason: `Nonlinear CCD zero-TOI refinement exhausted ${maxSubdivisions} subdivisions at t = 0.`,
              termination: "exhausted",
              witness: {
                filmSecond: filmSecondOffset,
                task: "conservativeNonlinearCcd",
                measured: ti1 - ti0,
                bound: 0,
                unit: "s",
                signedSlack: -(ti1 - ti0),
                iterations: subdivisions,
              },
            },
          };
        }
        stack.push(mid);
        ++subdivisions;
        continue;
      }
      return { status: "hit", toi: globalToi, subdivisions };
    }

    stack.pop();
    ti0 = ti1;
  }

  return { status: "clear", subdivisions };
}
const DEFAULT_CONSERVATIVE_RESCALING = 0.9;
const DEFAULT_MAX_SUBDIVISIONS = 64;

const LINEARIZATION_SLACK_CAP = 0.01;
