/** Publish changed fields before calling the listeners present at that instant. */
export function publishViewerSnapshot<Snapshot extends object>(
  state: { snapshot: Snapshot; readonly listeners: Set<() => void> },
  next: Snapshot,
  owner: "transport" | "playhead",
): void {
  const last: Snapshot = state.snapshot;
  if (
    (Object.keys(next) as (keyof Snapshot)[]).every(
      (key: keyof Snapshot): boolean => next[key] === last[key],
    )
  )
    return;
  state.snapshot = next;
  if (state.listeners.size === 0) return;
  const failures: unknown[] = [];
  for (const listener of [...state.listeners]) {
    try {
      listener();
    } catch (error: unknown) {
      failures.push(error);
    }
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(
      failures,
      `${failures.length} ${owner} snapshot listeners threw.`,
    );
}
