import type { MetadataRoute } from "next";

/** Lets phones put the site on the home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "বাজার মনিটর", short_name: "বাজার মনিটর", lang: "bn", id: "/",
    description: "কোন জেলায় কোন পণ্যের দাম কত, ক্রেতাদের দেওয়া দাম থেকে।",
    start_url: "/", display: "standalone", background_color: "#f5f7f5", theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "দাম দিন", url: "/add" }, { name: "বাজারের ফর্দ", url: "/list" }],
  };
}
