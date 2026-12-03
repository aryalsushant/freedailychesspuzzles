import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// The logo mark, full-bleed: iOS rounds the corners itself.
export default function AppleIcon() {
  const cell = (x: number, y: number, fill: string) => (
    <div
      style={{ position: "absolute", left: x, top: y, width: 60, height: 60, borderRadius: 8, background: fill }}
    />
  );
  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: "#1d1b17" }}>
        {cell(30, 30, "#f3efe6")}
        {cell(90, 90, "#f3efe6")}
        {cell(90, 30, "#8fa27a")}
        {cell(30, 90, "#8fa27a")}
        <div
          style={{
            position: "absolute",
            left: 120 - 14,
            top: 60 - 14,
            width: 28,
            height: 28,
            borderRadius: 14,
            background: "#f3efe6",
          }}
        />
      </div>
    ),
    size,
  );
}
