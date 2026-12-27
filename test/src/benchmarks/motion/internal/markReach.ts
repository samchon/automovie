import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";

const NAME = "automovie.benchmark.reach";

/**
 * Count the correction at a target separately from the replay that only fits its rates.
 * The old glass fixture comes from the trial folder just before it left the compiler.
 * All four probes live only in the in-memory bundle used for the counts.
 */
export function markReach() {
  const root = "packages/kinematics/src/internal/";
  const files = new Set<string>();
  function instrument(file: string, source: string): string {
    const note = (fields: string) => `reachProbe.publish({ ${fields} });`;
    const before = (site: string, fields: string) => {
      assert.equal(source.split(site).length, 2, `Unexpected reach site in ${file}`);
      return source.replace(site, () => note(fields) + "\n" + site);
    };
    let marked: string;
    switch (file) {
      case "packages/compiler/src/index.ts":
        files.add(file);
        return source + '\nexport { createPersonGlass } from "./internal/test/trial/createPersonGlass";\n';
      case root + "span-correcting/solveSpan.ts": {
        assert.equal(source.split("solveSecond(").length, 3, "Unexpected correction sites");
        const sites = /const (rated|knot): IAutoMovieStagingResult<ISolvedKnot> = solveSecond\(/gu;
        const kinds = Array.from(source.matchAll(sites), (one) => one[1]);
        assert.deepEqual(kinds, ["rated", "knot"]);
        marked = source.replace(sites, (site, kind: string) =>
          note(`kind: "${kind}", second, target: target !== undefined`) + "\n" + site);
        break;
      }
      case root + "target-solving/poseTarget.ts":
        marked = before("return {\n    success: true,\n    value: laid.length === 0".replaceAll("\n", source.includes("\r\n") ? "\r\n" : "\n"),
          'kind: "target", second, stated, near: last.near, pose: last.knot.pose, laid, open');
        break;
      case root + "joint-keeping/takeOver.ts":
        marked = before("const { until, faded } = change;", 'kind: "fade", second, body, freedom, until: change.until');
        break;
      default: return source;
    }
    assert(!source.includes("reachProbe"), `Already marked ${file}`);
    files.add(file);
    return marked + `\nimport { channel as reachChannel } from "node:diagnostics_channel";\nconst reachProbe = reachChannel("${NAME}");\n`;
  }
  return {
    instrument,
    finish() {
      assert.equal(files.size, 4, "Missing reach probe source");
      return { reach: true };
    },
  };
}

interface IBody {
  readonly body: number;
  readonly values: Float64Array;
}

interface IPart {
  readonly body: number;
  readonly coordinates: Int32Array;
}

type Event =
  | { kind: "rated" | "knot"; second: number; target: boolean }
  | { kind: "fade"; second: number; body: number; freedom: number | "root"; until: number }
  | {
    kind: "target"; second: number;
    stated(body: number, coordinate: number): boolean;
    near: { bodies: readonly IBody[] };
    pose: { bodies: readonly IBody[] };
    open: readonly IPart[];
    laid: readonly IPart[];
  };

/** Keep individual seconds and coordinates. A return to base does not prove that the same target caused it. */
export function countReach() {
  const spans: { second: number; target: boolean; ratesOnly: boolean }[] = [];
  const fades: { second: number; body: number; coordinate: number; until: number }[] = [];
  const differences: {
    second: number; body: number; coordinate: number; from: number; solved: number; laid: boolean;
  }[] = [];
  let targets = 0;
  function record(event: Event): void {
    const { second } = event;
    if (event.kind === "fade") {
      if (event.freedom !== "root")
        fades.push({ second, body: event.body, coordinate: event.freedom, until: event.until });
      return;
    }
    if (event.kind !== "target") {
      spans.push({ second, target: event.target, ratesOnly: event.kind === "rated" });
      return;
    }
    ++targets;
    for (const { body, coordinates } of event.open) {
      const near = event.near.bodies.find((one) => one.body === body);
      const moved = event.pose.bodies.find((one) => one.body === body);
      if (!near || !moved) continue;
      for (const coordinate of coordinates) {
        if (!event.stated(body, coordinate)) continue;
        const from = near.values[coordinate]!;
        const solved = moved.values[coordinate]!;
        if (from === solved) continue;
        const laid = event.laid.some((one) => one.body === body && one.coordinates.includes(coordinate));
        differences.push({ second, body, coordinate, from, solved, laid });
      }
    }
  }
  function read() {
    return {
      targets, spans, differences, fades,
      atTargets: spans.filter((one) => one.target && !one.ratesOnly).length,
      ratesAtTargets: spans.filter((one) => one.target && one.ratesOnly).length,
    };
  }
  return { record, read };
}

/** Observe a single synchronous compilation, including failed and repeated solves. */
export function traceReach<T>(run: () => T) {
  const counts = countReach();
  const receive = (event: unknown): void => counts.record(event as Event);
  const source = channel(NAME);
  source.subscribe(receive);
  try {
    const value = run();
    return { value, counts: counts.read() };
  } finally {
    source.unsubscribe(receive);
  }
}
