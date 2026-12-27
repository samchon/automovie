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
      spans.push({
        second,
        target: event.target,
        ratesOnly: event.kind === "rated",
      });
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
        const laid = event.laid.some(
          (one) => one.body === body && one.coordinates.includes(coordinate),
        );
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
      atTargets: spans.filter((one) => one.target && !one.ratesOnly).length,
      ratesAtTargets: spans.filter((one) => one.target && one.ratesOnly).length,
    };
  }
  return { record, read };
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
