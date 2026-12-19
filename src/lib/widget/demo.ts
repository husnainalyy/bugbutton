/** What the example app on the landing page tells the demo around it. The widget imports only the types. */
export type DemoEvidence = {
  errors: string[];
  requests: { method: string; path: string; status: number; body?: string }[];
  clicks: { selector: string; text: string }[];
};

export type DemoReport = DemoEvidence & { message: string; page: string };

export type DemoMessage = { type: "bugbutton:demo" } & (
  | ({ what: "seen" } & DemoEvidence)
  | { what: "sent"; report: DemoReport; screenshot: Blob | null }
  | { what: "saved" }
  | { what: "leave" }
);
