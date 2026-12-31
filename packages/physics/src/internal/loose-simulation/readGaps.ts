import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { clearanceFinding } from "../clearance/clearanceFinding";
import type { ILooseCase } from "./ILooseCase";

/** A pair of which nothing can be read is so far apart that nothing happens between both. */
const FAR: AutoMoviePhysicsClearanceReading.IReading = {
  distance: Infinity,
  near: Infinity,
  far: Infinity,
  exact: false,
  pointA: { x: 0, y: 0, z: 0 },
  pointB: { x: 0, y: 0, z: 0 },
  normal: { x: 0, y: 1, z: 0 },
};

const PRODUCER: string = "AutoMoviePhysicsClearanceReading.read";

/**
 * Read the distances of some pairs.
 *
 * Each distinct unreadable pair or exhausted surface refinement is reported once
 * with its location and uncertainty without re-measuring valid pairs, while unknown
 * pairs count as far so simulation can continue.
 *
 * @param indices Original pair numbers when only the misses of a prepared batch need reading.
 */
export function readGaps(
  one: Pick<ILooseCase, "report" | "work"> & Partial<Pick<ILooseCase, "links" | "clearance">>,
  props: AutoMoviePhysicsClearanceReading.IProps,
  indices?: readonly number[],
): readonly AutoMoviePhysicsClearanceReading.IReading[] {
  if (props.pairs.length) one.work?.debit("operations", props.pairs.length);
  if (one.clearance && one.links === props.bodies) {
    const exhaustedWarnings: {
      readonly index: number;
      readonly a: number;
      readonly b: number;
      readonly uncertainty: number;
    }[] = [];
    const raw = one.clearance.readBatch(
      props.pairs,
      props.places,
      props.near,
      (index, uncertainty) => {
        const pair = props.pairs[index]!;
        exhaustedWarnings.push({ index, a: pair.a, b: pair.b, uncertainty });
      },
    );
    const out: AutoMoviePhysicsClearanceReading.IReading[] = new Array(
      raw.length,
    );
    const badIndices: number[] = [];
    for (let i: number = 0; i < raw.length; ++i) {
      const entry = raw[i];
      if (entry === null) {
        badIndices.push(i);
        out[i] = FAR;
      } else {
        out[i] = entry;
      }
    }
    for (const { index, a, b, uncertainty } of exhaustedWarnings) {
      if (!one.report.once(`gaps/exhausted/${a}/${b}`)) continue;
      one.report.take({
        success: true,
        value: null,
        warnings: [{
          ...clearanceFinding(PRODUCER, {
            kind: "undecided",
            segments: ["pairs", indices?.[index] ?? index],
            value: uncertainty,
            expected: "Surface clearance refinement converged within the touch band",
            reason: `Pair (${a}, ${b}) exhausted its surface-distance refinement budget with an uncertainty gap of ${uncertainty.toPrecision(4)} m.`,
            fix: "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
          }),
          severity: "warning",
        }],
      });
    }
    if (
      props.near !== undefined &&
      props.near < 0 &&
      one.report.once(`gaps/near/${props.near}`)
    )
      one.report.take(AutoMoviePhysicsClearanceReading.read({ ...props, pairs: [] }));
    if (
      props.places.length < 7 * props.bodies.links.length &&
      one.report.once(`gaps/places/${props.places.length}`)
    )
      one.report.take(AutoMoviePhysicsClearanceReading.read({ ...props, pairs: [] }));
    if (badIndices.length > 0) {
      const unseenBad: {
        readonly index: number;
        readonly pair: AutoMoviePhysicsClearanceReading.IProps["pairs"][number];
      }[] = [];
      for (const index of badIndices) {
        const pair = props.pairs[index]!;
        if (one.report.once(`gaps/invalid/${pair.type}/${pair.a}/${pair.b}`))
          unseenBad.push({ index: indices?.[index] ?? index, pair });
      }
      if (unseenBad.length > 0) {
        // Validate ONLY the invalid subset so valid pairs are never re-measured.
        const diag = AutoMoviePhysicsClearanceReading.read({
          ...props,
          pairs: unseenBad.map(({ pair }) => pair),
        });
        if (!diag.success) {
          const remapped = diag.errors.map((err) => {
            if (err.segments[0] === "pairs" && typeof err.segments[1] === "number") {
              const entry = unseenBad[err.segments[1]];
              if (entry !== undefined) {
                return {
                  ...err,
                  segments: ["pairs", entry.index, ...err.segments.slice(2)],
                  reason: err.reason
                    .replace(`Pair ${err.segments[1]}`, `Pair (${entry.pair.a}, ${entry.pair.b})`)
                    .replace(`pair ${err.segments[1]}`, `pair (${entry.pair.a}, ${entry.pair.b})`),
                };
              }
            }
            return err;
          });
          one.report.take({ success: false, value: null, errors: remapped });
        }
      }
    }
    return out;
  }
  const read = AutoMoviePhysicsClearanceReading.read(props);
  // Forward BOTH errors and warnings (e.g. exhausted surface refinement on success) for every distinct fault.
  if (!read.success || (read.warnings !== undefined && read.warnings.length > 0))
    one.report.take(read);
  return read.value.map((oneReading) => oneReading ?? FAR);
}
