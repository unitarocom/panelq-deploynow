import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PANEL Q - 手書きクイズ",
    short_name: "PANEL Q",
    description: "みんなで楽しむ同期型手書きクイズ",
    start_url: "/",
    display: "standalone",
    background_color: "#101827",
    theme_color: "#facc15",
    lang: "ja",
  };
}

