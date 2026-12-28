/** Keep individual seconds and coordinates. A return to base does not prove that the same target caused it. */
export function countReach() {
  const spans: { second: number; target: boolean; ratesOnly: boolean }[] = [];
  const fades: { second: number; body: number; coordinate: number; until: number }[] = [];
  const differences: {
    second: number; body: number; coordinate: number; from: number; solved: number; laid: boolean;
  }[] = [];
  let targets = 0;
  let atTargets = 0;
  let ratesAtTargets = 0;
  function record(event: Event): void {
    const { second } = event;
    if (event.kind === "fade") {
      if (event.freedom !== "root")
        fades.push({ second, body: event.body, coordinate: event.freedom, until: event.until });
      return;
    }
    if (event.kind !== "target") {
      if (event.target) {
        if (event.kind === "rated") ++ratesAtTargets;
        else ++atTargets;
      }
      spans.push({
        second,
        target: event.target,
        ratesOnly: event.kind === "rated",
      });
      return;
    }
    ++targets;
    if (!event.open.length) return;
    const before = readBodies(event.near.bodies);
    const after = readBodies(event.pose.bodies);
    let held: Map<number, Set<number>> | undefined;
    for (const { body, coordinates } of event.open) {
      const near = before(body);
      if (!near) continue;
      const moved = after(body);
      if (!moved) continue;
      for (const coordinate of coordinates) {
        if (!event.stated(body, coordinate)) continue;
        const from = near.values[coordinate]!;
        const solved = moved.values[coordinate]!;
        if (from === solved) continue;
        if (!held) {
          held = new Map();
          for (const part of event.laid) {
            const id = part.body;
            let axes = held.get(id);
            if (!axes) {
              axes = new Set();
              held.set(id, axes);
            }
            for (const axis of part.coordinates) axes.add(axis);
          }
        }
        const laid = held.get(body)?.has(coordinate) ?? false;
        differences.push({ second, body, coordinate, from, solved, laid });
      }
    }
  }
  function read() {
    return {
      targets,
      spans,
      differences,
      fades,
      atTargets,
      ratesAtTargets,
    };
  }
  return { record, read };
}

/** Stop at the first match and remember the prefix for later requests. */
function readBodies(bodies: readonly IBody[]): (id: number) => IBody | undefined {
  let at = 0;
  const first = new Map<number, IBody>();
  return (id) => {
    if (Number.isNaN(id)) return undefined;
    const known = first.get(id);
    if (known) return known;
    while (at < bodies.length) {
      const body = bodies[at++]!;
      const key = body.body;
      if (key === id) {
        first.set(key, body);
        return body;
      }
      if (!first.has(key)) first.set(key, body);
    }
    return undefined;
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
