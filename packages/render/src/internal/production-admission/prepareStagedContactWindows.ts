import type { IStagedContact } from "./IStagedContact";

/**
 * Locate staged contacts at a layer instant in declaration order.
 *
 * Compare on the layer clock just as the collision reader does. Endpoints
 * that round to the same second can differ in whether they include it.
 * A motion inspection consumes all windows and needs no instant index.
 */
export function prepareStagedContactWindows(
  contacts: readonly IStagedContact[],
): (localSeconds?: number, offset?: number) => readonly IStagedContact[] {
  let order: number[] | undefined;
  let latest: Float64Array;
  let inclusive: Float64Array;
  const count: number = contacts.length;
  function build(node: number, from: number, to: number): void {
    if (to - from === 1) {
      const contact: IStagedContact = contacts[order![from]!]!;
      latest[node] = contact.end;
      inclusive[node] = contact.endInclusive ? contact.end : -Infinity;
      return;
    }
    const middle: number = Math.floor((from + to) / 2);
    build(2 * node, from, middle);
    build(2 * node + 1, middle, to);
    latest[node] = Math.max(latest[2 * node]!, latest[2 * node + 1]!);
    inclusive[node] = Math.max(inclusive[2 * node]!, inclusive[2 * node + 1]!);
  }
  return (localSeconds, offset: number = 0) => {
    if (localSeconds === undefined || count === 0) return contacts;
    if (order === undefined) {
      order = [...contacts.keys()].sort(
        (a: number, b: number): number => contacts[a]!.start - contacts[b]!.start,
      );
      latest = new Float64Array(4 * count);
      inclusive = new Float64Array(4 * count);
      build(1, 0, count);
    }
    const active: number[] = [];
    const second: number = localSeconds;
    function visit(node: number, from: number, to: number): void {
      const first: number = order![from]!;
      if (
        contacts[first]!.start + offset > second ||
        (latest[node]! + offset <= second && inclusive[node]! + offset < second)
      )
        return;
      if (to - from === 1) {
        active.push(first);
        return;
      }
      const middle: number = Math.floor((from + to) / 2);
      visit(2 * node, from, middle);
      visit(2 * node + 1, middle, to);
    }
    visit(1, 0, count);
    return active.sort((a, b): number => a - b).map((i) => contacts[i]!);
  };
}
