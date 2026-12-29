import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lumina", short_name: "Lumina", description: "Luz y bienestar", lang: "es-DO",
    start_url: "/", display: "standalone", background_color: "#F6F7F4", theme_color: "#3D483E",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
