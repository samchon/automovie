/**
 * Index chart rectangles while keeping their original addresses. An area
 * touches a patch only through its interior. A point on a shared edge belongs
 * to the first patch in declaration order, as does a contained rectangle.
 */
export function prepareRecoveryChartWindows(windows: readonly Window[]): {
  overlap: (u0: number, u1: number, v0: number, v1: number) => number[];
  containing: (u0: number, u1: number, v0: number, v1: number) => number;
} {
  function build(indices: number[]): INode {
    let u0: number = Infinity, u1: number = -Infinity;
    let v0: number = Infinity, v1: number = -Infinity;
    for (const index of indices) {
      const b: Window = windows[index]!;
      u0 = Math.min(u0, b[0]);
      u1 = Math.max(u1, b[1]);
      v0 = Math.min(v0, b[2]);
      v1 = Math.max(v1, b[3]);
    }
    const bounds: Window = [u0, u1, v0, v1];
    if (indices.length <= 8) return { bounds, indices };
    const axis: number = u1 - u0 >= v1 - v0 ? 0 : 2;
    function centre(index: number): number {
      const b: Window = windows[index]!;
      return b[axis]! + b[axis + 1]!;
    }
    indices.sort((a: number, b: number): number => centre(a) - centre(b));
    const middle: number = Math.floor(indices.length / 2);
    return {
      bounds,
      children: [build(indices.slice(0, middle)), build(indices.slice(middle))],
    };
  }
  const root: INode = build(windows.map((_, i: number): number => i));

  function containing(u0: number, u1: number, v0: number, v1: number): number {
    let first: number = -1;
    function covers(b: Window): boolean {
      return u0 >= b[0] && u1 <= b[1] && v0 >= b[2] && v1 <= b[3];
    }
    function visit(node: INode): void {
      if (!covers(node.bounds)) return;
      if (node.children) {
        visit(node.children[0]);
        visit(node.children[1]);
      } else
        for (const index of node.indices!)
          if ((first < 0 ||
            index < first) && covers(windows[index]!))
            first = index;
    }
    visit(root);
    return first;
  }

  function overlap(u0: number, u1: number, v0: number, v1: number): number[] {
    const found: number[] = [];
    function hits(b: Window): boolean {
      return u1 > b[0] && u0 < b[1] && v1 > b[2] && v0 < b[3];
    }
    function visit(node: INode): void {
      if (!hits(node.bounds)) return;
      if (node.children) {
        visit(node.children[0]);
        visit(node.children[1]);
      } else
        for (const index of node.indices!)
          if (hits(windows[index]!)) found.push(index);
    }
    visit(root);
    if (root.children) found.sort((a: number, b: number): number => a - b);
    return found;
  }
  return { containing, overlap };
}

type Window = readonly [number, number, number, number];

interface INode {
  bounds: Window;
  children?: readonly [INode, INode];
  indices?: readonly number[];
}
