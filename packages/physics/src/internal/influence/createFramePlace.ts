/** One writable placement per member of a prepared rule. */
export function createFramePlace() {
  return {
    at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    sources: [],
    given: new Float64Array(6),
  };
}
