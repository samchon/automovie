import { digest } from "./digest.ts";
import type { sessionTrace } from "./sessionTrace.ts";

/** The parent retains the full row for the verdict. Only its console copy can omit the payload. */
export function describeWitness(row: Readonly<Record<string, unknown>>) {
  const { trace, closed } = row as { trace?: Trace; closed?: Trace };
  return {
    ...row,
    ...(trace?.witness !== undefined && { trace: describe(trace) }),
    ...(closed?.witness !== undefined && { closed: describe(closed) }),
  };
}

type Trace = ReturnType<ReturnType<typeof sessionTrace>["finish"]>;

function describe({ witness, ...fields }: Trace) {
  const bytes = Buffer.from(witness, "base64");
  return { ...fields, bytes: bytes.length, signature: digest(bytes) };
}
