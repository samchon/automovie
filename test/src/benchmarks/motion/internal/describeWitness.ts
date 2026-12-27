import { digest } from "./digest.ts";

/** The parent retains the full row for the verdict. Only its console copy can omit the payload. */
export function describeWitness(row: Readonly<Record<string, unknown>>) {
  return { ...row,
    ...(typeof row.trace === "object" && row.trace !== null && { trace: describe(row.trace) }),
    ...(typeof row.closed === "object" && row.closed !== null && { closed: describe(row.closed) }),
  };
}

function describe(trace: object) {
  if (!("witness" in trace) || typeof trace.witness !== "string") return trace;
  const { witness, ...fields } = trace;
  const bytes = Buffer.from(witness, "base64");
  return { ...fields, bytes: bytes.length, signature: digest(bytes) };
}
