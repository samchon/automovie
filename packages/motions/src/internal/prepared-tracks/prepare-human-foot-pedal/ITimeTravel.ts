export interface ITimeTravel {
  type: "stop" | "pass";
  time: number;
  value: number;
}
