export type Device = "Phone" | "Computer" | "Tablet";

export function deviceOf(agent: string | null): Device | null {
  if (!agent) return null;
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(agent)) return "Tablet";
  return /Mobi|iPhone|Android/i.test(agent) ? "Phone" : "Computer";
}

function systemOf(agent: string): string | null {
  const apple = /iPhone|iPad/.exec(agent)?.[0];
  if (apple) return apple;
  if (/Android/.test(agent)) return "Android";
  if (/Mac OS X/.test(agent)) return "Mac";
  return /Windows/.test(agent) ? "Windows" : null;
}

/** "Safari on iPhone". The full string goes in a title. */
export function browserName(agent: string | null): string | null {
  if (!agent) return null;
  const browsers: [RegExp, string][] = [
    [/Edg\//, "Edge"],
    [/Firefox\//, "Firefox"],
    [/Chrome\/|CriOS\//, "Chrome"],
    [/Safari\//, "Safari"],
  ];
  const browser = browsers.find(([test]) => test.test(agent))?.[1] ?? "Unknown browser";
  const system = systemOf(agent);
  return system ? `${browser} on ${system}` : browser;
}
