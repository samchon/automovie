import type { HumanArmSegment } from "./HumanArmSegment";

interface IArmPart {
  part: number;
  owner: HumanArmSegment;
}

export type { IArmPart as IHumanArmPartOwner };
