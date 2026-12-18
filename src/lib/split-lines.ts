/* Splits a paragraph into one element per visual line. Lines are measured in
   the browser (probe spans, offsetTop), so the grouping follows the real font
   and width. Callers must restore the original text when they unmount. */
export const LINE_MASK_CLASS = "block overflow-hidden";
export const NK_LINE_MASK_CLASS = "block overflow-visible [clip-path:inset(0_-100vw)]";

export function groupLines(paragraph: HTMLElement, maskClassName = LINE_MASK_CLASS): HTMLElement[] {
  const words = paragraph.textContent?.trim().split(/\s+/) ?? [];
  paragraph.replaceChildren();
  const probes = words.map((word, index) => {
    const probe = document.createElement("span");
    probe.textContent = word + (index < words.length - 1 ? " " : "");
    paragraph.appendChild(probe);
    return probe;
  });

  const groups: string[][] = [];
  let current: string[] = [];
  let lastTop: number | null = null;
  probes.forEach((probe) => {
    const top = probe.offsetTop;
    if (lastTop !== null && Math.abs(top - lastTop) > 3) {
      groups.push(current);
      current = [];
    }
    current.push(probe.textContent?.trim() ?? "");
    lastTop = top;
  });
  if (current.length) groups.push(current);
  if (groups.length > 1 && groups[groups.length - 1].length === 1) {
    groups[groups.length - 2].push(groups.pop()?.[0] ?? "");
  }

  paragraph.replaceChildren();
  return groups.map((group) => {
    const mask = document.createElement("span");
    mask.className = maskClassName;
    const line = document.createElement("span");
    line.className = "js-line block";
    line.textContent = group.join(" ");
    mask.appendChild(line);
    paragraph.appendChild(mask);
    return line;
  });
}
