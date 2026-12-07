export interface IThreadRow {
  limb: "Arm" | "Leg";
  direction: "on" | "off";
  openingEvent: "sleeveOpening" | "footwearOpening";
  clearEvent: "sleeveClear" | "footwearWorn" | "footwearClear";
}
