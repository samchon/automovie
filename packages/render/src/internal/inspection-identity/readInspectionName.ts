/**
 * Read a name out of a table of names.
 *
 * @throws When the table lacks it, with every name it holds.
 */
export function readInspectionName<Name extends string>(
  key: string,
  text: string,
  names: Readonly<Record<Name, true>>,
  known: (text: string) => text is Name,
): Name {
  if (!known(text))
    throw new Error(
      `Inspection ${key} "${text}" is not one of ${Object.keys(names).join(", ")}`,
    );
  return text;
}
