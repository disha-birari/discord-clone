import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "BlockCord", short_name: "BlockCord", start_url: "/", display: "standalone", background_color: "#78a7ff", theme_color: "#5b9a42", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
