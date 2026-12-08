/**
 * The entity path of one performer.
 */
export function humanVerdictPathOf(
  paths: Readonly<Record<string, string>>,
  subject: string,
): string {
  const path: string | undefined = paths[subject];
  if (path === undefined)
    throw new Error(`The film gives no entity path for performer ${subject}.`);
  return path;
}
