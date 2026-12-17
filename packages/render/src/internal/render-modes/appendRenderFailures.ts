import type { IFailureVisit } from "./IFailureVisit";

/**
 * Append leaf failures in reporting order. An empty aggregate or a cycle
 * ends that branch. A shared cause can occur in several independent steps.
 */
export function appendRenderFailures(
  failures: unknown[],
  error: unknown,
): void {
  const active: Set<unknown> = new Set();
  const pending: IFailureVisit[] = [{ error, leave: false }];
  for (
    let current: IFailureVisit | undefined = pending.pop();
    current !== undefined;
    current = pending.pop()
  ) {
    if (current.leave) {
      active.delete(current.error);
      continue;
    }
    const values: unknown[] | undefined =
      current.error instanceof AggregateError &&
      !active.has(current.error) &&
      current.error.errors.length !== 0
        ? [...current.error.errors]
        : undefined;
    if (values === undefined) {
      failures.push(current.error);
      continue;
    }
    active.add(current.error);
    pending.push({ error: current.error, leave: true });
    for (let index: number = values.length - 1; index >= 0; --index)
      pending.push({ error: values[index], leave: false });
  }
}
