import { z } from "zod";

/** People type "myapp.lovable.app". Add https so it is a real address. */
function toUrl(value: string): URL | null {
  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value);
  const scheme = value.startsWith("localhost") ? "http" : "https";
  const text = hasScheme ? value : `${scheme}://${value}`;
  try {
    const url = new URL(text);
    const okHost = url.hostname === "localhost" || /^[^.]+(\.[^.]+)+$/.test(url.hostname);
    return (url.protocol === "https:" || url.protocol === "http:") && okHost ? url : null;
  } catch {
    return null;
  }
}

export const siteSchema = z.object({
  name: z.string().trim().min(1, "Give the site a name.").max(80, "Use at most 80 characters."),
  url: z
    .string()
    .trim()
    .min(1, "Enter the address of your site.")
    .max(400, "That address is too long.")
    .transform((value, ctx) => {
      const url = toUrl(value);
      if (!url) {
        ctx.addIssue({ code: "custom", message: "Enter an address like https://myapp.lovable.app." });
        return z.NEVER;
      }
      // No query, hash or login details. The path is only for showing it back.
      return { href: `${url.origin}${url.pathname}`.replace(/\/$/, ""), origin: url.origin };
    }),
});
