/**
 * Triggers a browser file download from an in-memory string.
 * Adds a UTF-8 BOM for CSV files so Excel on Windows preserves French accents,
 * attaches the link inside any open modal dialog so it is not blocked by inert body,
 * and delays revoking the object URL so the download stream has time to start.
 */
export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string
): void {
  const payload =
    mimeType.includes("text/csv") && !content.startsWith("\uFEFF")
      ? `\uFEFF${content}`
      : content;

  const blob = new Blob([payload], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";

  const container = document.querySelector("dialog[open]") ?? document.body;
  container.appendChild(link);
  link.click();
  container.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
