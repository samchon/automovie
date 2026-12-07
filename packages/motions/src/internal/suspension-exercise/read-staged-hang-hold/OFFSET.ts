import { NUMBER } from "./NUMBER";

export const OFFSET: RegExp = new RegExp(
  `^${NUMBER},${NUMBER},${NUMBER}:${NUMBER},${NUMBER},${NUMBER},${NUMBER}:(of|world)$`,
  "u",
);
