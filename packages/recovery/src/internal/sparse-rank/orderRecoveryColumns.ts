import type { IRecoveryColumnElimination } from "./IRecoveryColumnElimination";

/**
 * Order the columns of a sparse matrix so that its triangular factor stays
 * sparse, and list what can become nonzero in it.
 *
 * Each step eliminates a column with the fewest remaining neighbours, counted
 * as in the approximate minimum degree method: the neighbours in the newest
 * clique exactly, and those in the older ones once per clique. Among columns with
 * equal counts the one counted last is taken, so the result is repeatable.
 *
 * @param count The number of columns.
 * @param cliques Sets of columns that share a row; every row of the matrix
 *   lies inside one of them.
 * @see https://doi.org/10.1137/S0895479894278952
 */
export function orderRecoveryColumns(
  count: number,
  cliques: Iterable<Iterable<number>>,
): IRecoveryColumnElimination {
  const members: (number[] | null)[] = [];
  const cliquesOf: number[][] = Array.from({ length: count }, (): number[] => []);
  for (const clique of cliques) {
    const columns: number[] = [...new Set(clique)];
    for (const column of columns) cliquesOf[column]!.push(members.length);
    members.push(columns);
  }
  // An absorbed clique keeps its size at zero, a live one counts live columns.
  const sizes: number[] = members.map((columns: number[] | null): number => columns!.length);
  const degrees: Float64Array = new Float64Array(count);
  const byDegree: number[][] = [];
  function enter(column: number, degree: number): void {
    degrees[column] = degree;
    (byDegree[degree] ??= []).push(column);
  }
  for (let column: number = count - 1; column >= 0; column--)
    enter(column, cliquesOf[column]!.reduce((sum: number, clique: number): number => sum + sizes[clique]! - 1, 0));
  const columns: Int32Array = new Int32Array(count);
  const positions: Int32Array = new Int32Array(count).fill(-1);
  const eliminated: number[][] = [];
  const inNewest: Int32Array = new Int32Array(count).fill(-1);
  const outside: Map<number, number> = new Map();
  let least: number = 0;
  for (let position: number = 0; position < count; position++) {
    let pivot: number = -1;
    while (pivot < 0) {
      const waiting: number[] | undefined = byDegree[least];
      if (waiting === undefined || waiting.length === 0) {
        least++;
        continue;
      }
      const column: number = waiting.pop()!;
      // An entry is out of date once its column moved to another degree.
      if (positions[column] === -1 && degrees[column] === least) pivot = column;
    }
    columns[position] = pivot;
    positions[pivot] = position;
    const newest: number[] = [];
    for (const clique of cliquesOf[pivot]!) {
      for (const column of members[clique]!)
        if (positions[column] === -1 && inNewest[column] !== position) {
          inNewest[column] = position;
          newest.push(column);
        }
      members[clique] = null;
    }
    cliquesOf[pivot] = [];
    eliminated.push(newest);
    if (newest.length === 0) continue;
    // How many columns of each touched clique lie outside the newest one.
    outside.clear();
    for (const column of newest) {
      const live: number[] = cliquesOf[column]!.filter(
        (clique: number): boolean => members[clique] !== null,
      );
      cliquesOf[column] = live;
      for (const clique of live)
        outside.set(clique, (outside.has(clique) ? outside.get(clique)! : sizes[clique]!) - 1);
    }
    for (const [clique, left] of outside) if (left === 0) members[clique] = null;
    const name: number = members.length;
    members.push(newest);
    sizes.push(newest.length);
    for (const column of newest) {
      let degree: number = newest.length - 1;
      const live: number[] = [];
      for (const clique of cliquesOf[column]!)
        if (members[clique] !== null) {
          degree += outside.get(clique)!;
          live.push(clique);
        }
      live.push(name);
      cliquesOf[column] = live;
      // No column can have more neighbours than there are columns left.
      degree = Math.min(degree, count - position - 2);
      if (degree < least) least = degree;
      if (degree !== degrees[column]) enter(column, degree);
    }
  }
  return {
    columns,
    positions,
    patterns: eliminated.map(
      (newest: number[]): Int32Array =>
        Int32Array.from(newest, (column: number): number => positions[column]!).sort(),
    ),
  };
}
