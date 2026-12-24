import type { IRecoveryColumnElimination } from "./IRecoveryColumnElimination";

/**
 * Order the columns of a sparse matrix so that its triangular factor stays
 * sparse, and list what can become nonzero in it.
 *
 * Each step eliminates a column with the fewest remaining neighbours, counted
 * as in the approximate minimum degree method. A neighbour by a row of the
 * matrix counts once, however many rows it shares. An eliminated column joins
 * its neighbours into one clique: the neighbours in the newest clique count
 * exactly, those in an older one once per clique, and never more than the
 * previous count and the newest clique allow. Among columns with equal counts
 * the one counted last is taken, so the result is repeatable.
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
  const joined: Set<number>[] = Array.from(
    { length: count },
    (): Set<number> => new Set(),
  );
  for (const clique of cliques) {
    const columns: number[] = [...new Set(clique)];
    for (const column of columns)
      for (const other of columns)
        if (other !== column) joined[column]!.add(other);
  }
  // The neighbours by a row that no clique of an eliminated column holds yet.
  const neighbours: number[][] = joined.map(
    (columns: Set<number>): number[] => [...columns],
  );
  // The clique that each step leaves, or null once a later one holds it.
  const members: (number[] | null)[] = [];
  const cliquesOf: number[][] = Array.from(
    { length: count },
    (): number[] => [],
  );
  const degrees: Float64Array = new Float64Array(count);
  const byDegree: number[][] = [];
  function enter(column: number, degree: number): void {
    degrees[column] = degree;
    (byDegree[degree] ??= []).push(column);
  }
  for (let column: number = count - 1; column >= 0; column--)
    enter(column, neighbours[column]!.length);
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
    function gather(sources: readonly number[]): void {
      for (const column of sources)
        if (positions[column] === -1 && inNewest[column] !== position) {
          inNewest[column] = position;
          newest.push(column);
        }
    }
    gather(neighbours[pivot]!);
    for (const clique of cliquesOf[pivot]!) {
      gather(members[clique]!);
      members[clique] = null;
    }
    neighbours[pivot] = [];
    cliquesOf[pivot] = [];
    eliminated.push(newest);
    members.push(newest);
    // How many columns of each touched clique lie outside the newest one. A
    // live clique holds no eliminated column: the step that eliminates one of
    // its columns replaces it.
    outside.clear();
    for (const column of newest) {
      const live: number[] = cliquesOf[column]!.filter(
        (clique: number): boolean => members[clique] !== null,
      );
      cliquesOf[column] = live;
      for (const clique of live)
        outside.set(clique, (outside.has(clique) ? outside.get(clique)! : members[clique]!.length) - 1);
    }
    for (const [clique, left] of outside)
      if (left === 0) members[clique] = null;
    for (const column of newest) {
      // The newest clique now holds the pivot's neighbours among themselves.
      const own: number[] = neighbours[column]!.filter(
        (other: number): boolean => positions[other] === -1 && inNewest[other] !== position,
      );
      neighbours[column] = own;
      let degree: number = own.length + newest.length - 1;
      const live: number[] = [];
      for (const clique of cliquesOf[column]!)
        if (members[clique] !== null) {
          degree += outside.get(clique)!;
          live.push(clique);
        }
      live.push(position);
      cliquesOf[column] = live;
      degree = Math.min(
        degree,
        // Only the newest clique can add neighbours to the previous ones.
        degrees[column]! + newest.length - 1,
        // No column can have more neighbours than there are columns left.
        count - position - 2,
      );
      if (degree < least) least = degree;
      if (degree !== degrees[column]) enter(column, degree);
    }
  }
  return {
    columns,
    positions,
    patterns: eliminated.map((newest: number[]): Int32Array =>
      Int32Array.from(newest, (column: number): number => positions[column]!).sort(),
    ),
  };
}
