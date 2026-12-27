/**
 * Find the first even count whose prism stays within the requested spread.
 * The excess decreases as pi/count decreases. Keep the accepted end and its
 * exact value so that equality and rounding use the same cosine as the prism.
 */
export function cylinderSides(out: (sides: number) => number, spread: number) {
  let sides = 4;
  let low = 2;
  let excess = out(sides);
  while (excess > spread) {
    low = sides;
    sides *= 2;
    excess = out(sides);
  }
  while (sides - low > 2) {
    const middle = 2 * Math.floor((low + sides) / 4);
    const value = out(middle);
    if (value > spread) low = middle;
    else {
      sides = middle;
      excess = value;
    }
  }
  return { sides, excess };
}
