import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hữu Tâm — Quản lý đội xe",
    short_name: "Hữu Tâm",
    description: "Xem đội xe và quản lý phương tiện, tài xế, bàn giao, chi phí.",
    start_url: "/mobile",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    background_color: "#f3f6fb",
    theme_color: "#2161c2",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
