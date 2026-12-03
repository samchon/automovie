import { leggedArticulation } from "./leggedArticulation";
import type { ILimbKey } from "./ILimbKey";
import type { PostureBend } from "./PostureBend";

export interface IPostureLimb<Link extends string> {
  id: string;
  parent: Link;
  links: readonly Link[];
  keys: readonly ILimbKey[];
  close: ReturnType<typeof leggedArticulation.prepareClose>;
  bend: PostureBend | null;
}
