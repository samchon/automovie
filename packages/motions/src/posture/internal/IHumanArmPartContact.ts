import type { IHumanArmPartOwner as IArmPart } from "../../internal/arm-trajectory/clearance/IHumanArmPartOwner";
import { prepareHumanPartContacts } from "./prepareHumanPartContacts";

export interface IHumanArmPartContact extends IArmPart {
  fixedFirst: boolean;
  reference: number;
  read: ReturnType<ReturnType<typeof prepareHumanPartContacts>>["read"];
}
