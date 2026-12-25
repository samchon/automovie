/**
 * Address a finding of a called operation in the input of its caller.
 *
 * `places` tells which field of the caller supplied each field of the called
 * operation. The longest listed address that contains the path decides, and
 * the rest of the path stays. An unlisted path is returned unchanged.
 */
export function relocateRecoveryPath(
  path: string,
  places: Readonly<Record<string, string>>,
): string {
  let found: string | null = null;
  for (const from of Object.keys(places))
    if (
      (path === from ||
        path.startsWith(`${from}.`) ||
        path.startsWith(`${from}[`)) &&
      (found === null || from.length > found.length)
    )
      found = from;
  return found === null ? path : places[found]! + path.slice(found.length);
}
