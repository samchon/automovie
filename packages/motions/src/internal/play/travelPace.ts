/** Preferred walking Froude number (PMID 21653821) and the declared running paces. */
export function travelPace(name: "normal" | "jog" | "run" | "sprint") {
  // Running duty factors follow Alexander (1984) and Novacheck (1998).
  switch (name) {
    case "normal": return { froude: 0.25 };
    case "jog": return { froude: 0.6, duty: 0.4 };
    case "run": return { froude: 1.3, duty: 0.35 };
    case "sprint": return { froude: 5, duty: 0.25 };
  }
}
