import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const BRAND = "#ff5a1f";
const INK = "#14152b";

// The logo mark's face, full-bleed: iOS rounds the corners itself.
export default function AppleIcon() {
  const cell = (x: number, y: number, fill: string) => (
    <div
      style={{ position: "absolute", left: x, top: y, width: 52, height: 52, borderRadius: 12, background: fill }}
    />
  );
  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: BRAND }}>
        {cell(36, 36, "#ffffff")}
        {cell(92, 92, "#ffffff")}
        {cell(92, 36, INK)}
        {cell(36, 92, INK)}
      </div>
    ),
    size,
  );
}
