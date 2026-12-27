/** The members of a record that were given, so that no absent one is written. A record without an absent one is handed back itself. */
export function stated<T extends object>(record: T): T {
  if (!Object.values(record).includes(undefined)) return record;
  return Object.fromEntries(
    Object.entries(record).filter(
      ([, value]: [string, unknown]): boolean => value !== undefined,
    ),
  ) as T;
}
