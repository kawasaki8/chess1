import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TemurLang Chess",
    short_name: "TemurLang",
    description: "Think. Move. Conquer. International luxury chess platform.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0B0F",
    theme_color: "#D4AF37",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
