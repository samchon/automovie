/** The members of a record that were given, so that no absent one is written. */
export function stated<T extends object>(record: T): T {
  return Object.fromEntries(
    Object.entries(record).filter(
      ([, value]: [string, unknown]): boolean => value !== undefined,
    ),
  ) as T;
}
