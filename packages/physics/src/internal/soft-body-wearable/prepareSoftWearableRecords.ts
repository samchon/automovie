/**
 * Prepare the refusal of a frame that names one subject twice.
 */
export function prepareSoftWearableRecords<Record>(
  names: readonly string[],
  label: string,
  identity: (entry: Record) => string,
): (entries: readonly Record[], step: number) => (Record | undefined)[] {
  const places: Map<string, number> = new Map(
    names.map((name: string, index: number): [string, number] => [name, index]),
  );
  return (entries: readonly Record[], step: number): (Record | undefined)[] => {
    const slots: (Record | undefined)[] = new Array(names.length);
    const seen: Set<string> = new Set();
    for (const entry of entries) {
      const id: string = identity(entry);
      if (seen.has(id))
        throw new Error(
          `wearable soft frame[${step}] ${label} ids must be unique`,
        );
      seen.add(id);
      const place: number | undefined = places.get(id);
      if (place !== undefined) slots[place] = entry;
    }
    return slots;
  };
}
