import { portableFileName } from "../capture-layout/portableFileName";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";

/**
 * A round name, which is its folder's name, or null when the key is absent.
 */
export function capturePlanRoundName(
  key: string,
  text: string | null,
): string | null {
  if (text === null) return null;
  const name: string = text.normalize("NFC");
  if (portableFileName(name) !== name)
    refuseCapturePlanValue(
      key,
      text,
      "a name that every file system can give one folder",
    );
  return name;
}
