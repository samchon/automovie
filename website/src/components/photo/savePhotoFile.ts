/** Download locally without including a photo, its name or the detector output. */
export function savePhotoFile(text: string, name: string): void {
  const link: HTMLAnchorElement = document.createElement("a");
  const type: string = name.endsWith(".mhm") ? "text/plain" : "application/json";
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout((): void => URL.revokeObjectURL(link.href), 0);
}
