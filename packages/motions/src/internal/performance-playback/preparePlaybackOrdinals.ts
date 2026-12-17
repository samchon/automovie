/** Cover closed leaf ranges and read their ordinals in authored order. */
export function preparePlaybackOrdinals(
  leafCount: number,
  write: (cover: (first: number, last: number, ordinal: number) => void) => void,
): (leaf: number) => readonly number[] {
  const size: number = 2 ** Math.ceil(Math.log2(Math.max(1, leafCount)));
  const nodes: (number[] | undefined)[] = new Array(2 * size);
  // Use the canonical segment-tree cover from Engine's prepareFirstContaining.
  write((first: number, last: number, ordinal: number): void => {
    let left: number = size + first;
    let right: number = size + last;
    while (left <= right) {
      if (left % 2 === 1) {
        (nodes[left] ??= []).push(ordinal);
        ++left;
      }
      if (right % 2 === 0) {
        (nodes[right] ??= []).push(ordinal);
        --right;
      }
      left = Math.floor(left / 2);
      right = Math.floor(right / 2);
    }
  });

  const empty: readonly number[] = [];
  return (leaf: number): readonly number[] => {
    let single: readonly number[] = empty;
    let merged: number[] | undefined;
    for (let node: number = size +
      leaf; node > 0; node = Math.floor(node / 2)) {
      const ordinals: number[] | undefined = nodes[node];
      if (ordinals === undefined) continue;
      if (single === empty) single = ordinals;
      else {
        merged ??= [...single];
        for (const ordinal of ordinals) merged.push(ordinal);
      }
    }
    return merged?.sort((a: number, b: number): number => a - b) ?? single;
  };
}
