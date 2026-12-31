interface IHeight {
  readonly second: number;
  readonly y: number;
  readonly vy: number;
}

/** Bound the displacement by free fall from the start and by reversed free fall from the end. */
export function supportMargin(a: IHeight, b: IHeight, gravity: number) {
  const h = b.second - a.second;
  const fall = gravity * h * h / 2;
  return {
    from: a.second, to: b.second,
    height: b.y - a.y - a.vy * h + fall,
    braking: a.y - b.y + b.vy * h + fall,
    speed: b.vy - a.vy + gravity * h,
  };
}
