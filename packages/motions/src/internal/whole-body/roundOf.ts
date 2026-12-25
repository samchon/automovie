/** A place turned to the left about the upright through the origin, by so many degrees. */
export function roundOf({ x = 0, z = 0 }: { readonly x?: number; readonly z?: number }, degrees: number): { readonly x: number; readonly z: number } {
  const [cosine, sine] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return { x: x * cosine + z * sine, z: z * cosine - x * sine };
}
