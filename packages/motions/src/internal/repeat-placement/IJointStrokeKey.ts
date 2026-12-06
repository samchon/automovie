/** A cycle key's time and the scaled weights on the two angle sets. */
export interface IJointStrokeKey {
  type: "stop" | "pass";
  time: number;
  primary: number;
  secondary: number;
}
