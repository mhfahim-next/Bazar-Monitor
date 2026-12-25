import icons from "../../manifest";

/** For the volunteers' own address, where "/" is the panel: lets a phone keep it on the home screen. */
export function GET() {
  return Response.json({
    name: "বাজার মনিটর: ভলান্টিয়ার", short_name: "দাম লিখুন", lang: "bn", id: "/", start_url: "/", display: "standalone",
    background_color: "#f5f7f5", theme_color: "#ffffff", icons: icons().icons,
  }, { headers: { "Content-Type": "application/manifest+json" } });
}
