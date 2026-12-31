import type * as THREE from "three";

/**
 * Coalesce newly dirtied element ranges into an attribute's pending GPU upload
 * ranges so overlapping ranges merge immediately and repeated or rising edits
 * avoid quadratic re-sorts and copies.
 */
export function mergeAttributeUpdateRanges(
  attribute: THREE.BufferAttribute,
  additions: readonly { readonly start: number; readonly count: number }[],
): void {
  if (additions.length === 0) return;
  const existing: readonly { start: number; count: number }[] =
    attribute.updateRanges;

  const descending: boolean =
    existing.length >= 2 && existing[0]!.start > existing[existing.length - 1]!.start;

  // Fast path: single addition against empty or monotonic (ascending or descending) disjoint ranges.
  if (additions.length === 1) {
    const add = additions[0]!;
    if (add.count <= 0) return;
    const addStart: number = add.start;
    const addEnd: number = addStart + add.count;
    if (existing.length === 0) {
      attribute.addUpdateRange(addStart, add.count);
      return;
    }
    const last = existing[existing.length - 1]!;
    if (existing.length === 1) {
      if (addStart > last.start + last.count || addEnd < last.start) {
        attribute.addUpdateRange(addStart, add.count);
        return;
      }
      if (last.start <= addStart && last.start + last.count >= addEnd) return;
    } else if (descending) {
      if (addEnd < last.start) {
        attribute.addUpdateRange(addStart, add.count);
        return;
      }
      // Binary search containment in O(log E) over descending starts.
      let lo: number = 0;
      let hi: number = existing.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >> 1;
        if (existing[mid]!.start > addStart) lo = mid + 1;
        else hi = mid;
      }
      if (lo < existing.length) {
        const covering = existing[lo]!;
        if (covering.start <= addStart && covering.start + covering.count >= addEnd)
          return;
      }
    } else {
      if (addStart > last.start + last.count) {
        attribute.addUpdateRange(addStart, add.count);
        return;
      }
      // Check containment in O(log E) so repeated edits on an already-pending range do zero work.
      let lo: number = 0;
      let hi: number = existing.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >> 1;
        if (existing[mid]!.start <= addStart) lo = mid + 1;
        else hi = mid;
      }
      if (lo > 0) {
        const covering = existing[lo - 1]!;
        if (covering.start + covering.count >= addEnd) return;
      }
    }
  }

  // Coalesce additions into sorted disjoint [start, end) intervals first (also handles first batch).
  const sortedAdds: { start: number; end: number }[] = [];
  for (let i: number = 0; i < additions.length; ++i) {
    const add = additions[i]!;
    if (add.count > 0)
      sortedAdds.push({ start: add.start, end: add.start + add.count });
  }
  if (sortedAdds.length === 0) return;
  if (sortedAdds.length > 1)
    sortedAdds.sort(
      (
        a: { start: number; end: number },
        b: { start: number; end: number },
      ): number => a.start - b.start || a.end - b.end,
    );
  const mergedAdds: { start: number; end: number }[] = [sortedAdds[0]!];
  for (let i: number = 1; i < sortedAdds.length; ++i) {
    const next = sortedAdds[i]!;
    const tail = mergedAdds[mergedAdds.length - 1]!;
    if (next.start <= tail.end) {
      if (next.end > tail.end) tail.end = next.end;
    } else {
      mergedAdds.push(next);
    }
  }

  if (existing.length === 0) {
    for (let i: number = 0; i < mergedAdds.length; ++i) {
      const range = mergedAdds[i]!;
      attribute.addUpdateRange(range.start, range.end - range.start);
    }
    return;
  }

  // Append directly if all coalesced additions extend the current monotonic tail without overlap.
  const existingLast = existing[existing.length - 1]!;
  if (!descending && mergedAdds[0]!.start > existingLast.start + existingLast.count) {
    for (let i: number = 0; i < mergedAdds.length; ++i) {
      const range = mergedAdds[i]!;
      attribute.addUpdateRange(range.start, range.end - range.start);
    }
    return;
  }
  if (descending && mergedAdds[mergedAdds.length - 1]!.end < existingLast.start) {
    for (let i: number = mergedAdds.length - 1; i >= 0; --i) {
      const range = mergedAdds[i]!;
      attribute.addUpdateRange(range.start, range.end - range.start);
    }
    return;
  }

  // Linear merge of two sorted disjoint lists without re-sorting existing ranges.
  const orderedExisting: readonly { start: number; count: number }[] = descending
    ? existing.slice().reverse()
    : existing;
  const output: { start: number; end: number }[] = [];
  let ei: number = 0;
  let ai: number = 0;
  while (ei < orderedExisting.length || ai < mergedAdds.length) {
    let nextStart: number;
    let nextEnd: number;
    if (
      ai >= mergedAdds.length ||
      (ei < orderedExisting.length &&
        orderedExisting[ei]!.start <= mergedAdds[ai]!.start)
    ) {
      const e = orderedExisting[ei++]!;
      nextStart = e.start;
      nextEnd = e.start + e.count;
    } else {
      const a = mergedAdds[ai++]!;
      nextStart = a.start;
      nextEnd = a.end;
    }
    const prev = output[output.length - 1];
    if (prev !== undefined && nextStart <= prev.end) {
      if (nextEnd > prev.end) prev.end = nextEnd;
    } else {
      output.push({ start: nextStart, end: nextEnd });
    }
  }

  attribute.clearUpdateRanges();
  for (let i: number = 0; i < output.length; ++i) {
    const range = output[i]!;
    attribute.addUpdateRange(range.start, range.end - range.start);
  }
}
