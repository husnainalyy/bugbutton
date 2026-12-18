import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BugButton",
    short_name: "BugButton",
    description: "Visitors report the bug. You paste the fix.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "en",
    icons: [{ src: "/apple-icon.ico", sizes: "64x64", type: "image/x-icon" }],
  };
}
