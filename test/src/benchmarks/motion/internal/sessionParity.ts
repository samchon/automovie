import type { sessionRequests } from "./sessionRequests.ts";

/** A missing cold control cannot establish that a warm zero skipped work. */
export function sessionParity(
  label: string,
  state: sessionRequests.IBatch["state"],
  work: Readonly<Record<string, number>>,
): string[] {
  const faults: string[] = [];
  const solves = work["pose.solve"] ?? 0;
  if ((label === "repeat" || label.endsWith("warm-a")) && solves !== 0)
    faults.push(label + " solved " + solves + " unchanged poses");
  if ((label === "cold" || label === "fresh-a" || label === "fresh-b" ||
      label.endsWith("start-a") || label.endsWith("fresh-again") || state === "evicted") && solves === 0)
    faults.push(label + " did not execute the cold pose control");
  if (state === "evicted" && (work["store.retainedBytes"] ?? 0) !== 0)
    faults.push(label + " retained answers beyond zero capacity");
  if (state === "evicted" && !Object.entries(work).some(([key, n]) => key.endsWith(".evict") && n > 0))
    faults.push(label + " did not evict a record at zero capacity");
  const hits = work["store.sharedHit"] ?? 0;
  if (label === "store-shared" && !hits)
    faults.push("The second session missed every shared invariant");
  if (state === "populate" && !work["store.writeAttempts"])
    faults.push("The first shared session did not offer an invariant");
  if (state === "populate" && !work["store.insertions"])
    faults.push("The first shared session inserted no invariant");
  if ((state === "disabled" || state === "closed") && work["store.insertions"])
    faults.push(state + " accepted a shared entry");
  if ((state === "mismatch" || state === "disabled" || state === "closed") && hits)
    faults.push(state + " unexpectedly reused " + hits + " shared answers");
  if ((state === "mismatch" || state === "disabled" || state === "closed") && !work["store.readAttempts"])
    faults.push(state + " did not try to read a shared answer");
  return faults;
}
