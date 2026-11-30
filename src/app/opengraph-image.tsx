import { ImageResponse } from "next/og";

export const alt = "Already Reacted? Search every Double Take Reacts reaction video.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#09090b",
          color: "#fafafa",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          Already Reacted<span style={{ color: "#f472b6" }}>?</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            Has Double Take reacted to it?
          </div>
          <div style={{ fontSize: 34, color: "#a1a1aa" }}>
            Search every song and album from the channel&apos;s reaction videos.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
