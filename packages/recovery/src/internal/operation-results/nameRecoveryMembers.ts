/**
 * Give every member of a list a name of its own. A member keeps its given name
 * unless that is blank or an earlier member has it. The stand-in is the prefix
 * and the place in the list.
 */
export function nameRecoveryMembers(
  ids: readonly string[],
  prefix: string,
): string[] {
  const given: ReadonlySet<string> = new Set(ids);
  const used: Set<string> = new Set();
  return ids.map((id: string, index: number): string => {
    let name: string = id;
    if (id.trim() === "" || used.has(id)) {
      name = `${prefix}-${index}`;
      for (let n: number = 2; given.has(name) || used.has(name); n++)
        name = `${prefix}-${index}-${n}`;
    }
    used.add(name);
    return name;
  });
}
