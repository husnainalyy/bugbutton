import { readAppUrl } from "@/lib/env";

export function scriptTag(publicKey: string): string {
  return `<script src="${readAppUrl()}/widget.js" data-key="${publicKey}" defer></script>`;
}

/** Pasted into Lovable, Cursor, Bolt or v0. */
export function tellYourBuilder(publicKey: string): string {
  return `Add this script tag to index.html just before the closing body tag, and change nothing else:\n${scriptTag(publicKey)}`;
}
