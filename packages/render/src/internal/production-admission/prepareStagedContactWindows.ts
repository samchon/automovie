import type { ISweptCollisionCell } from "../collision-inspection/ISweptCollisionCell";
import type { IStagedContact } from "./IStagedContact";

/**
 * Locate staged contacts at a layer instant and across its motion cells in declaration order.
 *
 * Compare on the layer clock just as the collision reader does. Endpoints
 * that round to the same second can differ in whether they include it.
 * Each cell may have its own clock. Shift contact endpoints before comparing
 * them, just as contactAllowancesAtLayer does for the final pair check.
 */
export function prepareStagedContactWindows(
  contacts: readonly IStagedContact[],
): (
  localSeconds?: number,
  offset?: number,
  sweeps?: readonly ISweptCollisionCell[],
  through?: number,
  stagedOnly?: boolean,
) => readonly IStagedContact[] {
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
  return (localSeconds, offset: number = 0, sweeps, through = localSeconds, stagedOnly = false) => {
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
    let start: number = localSeconds;
    const last: number = through ?? localSeconds;
    const useActiveEnd: boolean = stagedOnly && last > start;
    let end: number = useActiveEnd ? start : last;
    let shift: number = offset;
    const seen = sweeps?.length || useActiveEnd ? new Set<number>() : undefined;
    function visit(node: number, from: number, to: number): void {
      const first: number = order![from]!;
      if (
        contacts[first]!.start + shift > end ||
        (latest[node]! + shift <= start && inclusive[node]! + shift < start)
      )
        return;
      if (to - from === 1) {
        if (!seen?.has(first)) {
          seen?.add(first);
          active.push(first);
        }
        return;
      }
      const middle: number = Math.floor((from + to) / 2);
      visit(2 * node, from, middle);
      visit(2 * node + 1, middle, to);
    }
    visit(1, 0, count);
    if (useActiveEnd) {
      // boundPairMeeting reads the start's allowances. A window starting
      // inside the span can split a grant, but cannot grant depth by itself.
      // Beyond the last active end, both a split and no grant give zero.
      // Authored grants can outlive every staged grant, so they bypass this
      // limit. Certified cells below always need their exact split answer.
      for (const index of active)
        end = Math.max(end, contacts[index]!.end + shift);
      end = Math.min(last, end);
      if (end > start) visit(1, 0, count);
    }
    if (sweeps?.length) {
      // Many pairs use the same cells. Join touching cells on the same
      // clock before searching, without filling gaps between disjoint cells.
      const cells = [...sweeps].sort((a, b) =>
        a.filmOffset - b.filmOffset || a.props.startSeconds - b.props.startSeconds,
      );
      for (let i = 0; i < cells.length;) {
        const cell = cells[i++]!;
        shift = -cell.filmOffset;
        start = cell.props.startSeconds;
        end = cell.props.endSeconds;
        while (i < cells.length && cells[i]!.filmOffset === cell.filmOffset &&
          cells[i]!.props.startSeconds <= end)
          end = Math.max(end, cells[i++]!.props.endSeconds);
        visit(1, 0, count);
      }
    }
    return active.sort((a, b): number => a - b).map((i) => contacts[i]!);
  };
}
