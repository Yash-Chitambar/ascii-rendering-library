"use client"

import { AsciiMedia } from "@/components/ascii"

const testImageOne =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Crect width='640' height='360' fill='%230f172a'/%3E%3Ccircle cx='220' cy='180' r='110' fill='%23f97316'/%3E%3C/svg%3E"

const testImageTwo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Crect width='640' height='360' fill='%23042251'/%3E%3Crect x='180' y='90' width='280' height='180' fill='%2322d3ee'/%3E%3C/svg%3E"

export default function AsciiTestPage() {
  return (
    <main
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: 16,
        minHeight: "100vh",
        padding: 16,
        background: "#020617",
      }}
    >
      <AsciiMedia
        className="ascii-test-instance ascii-test-2d-a"
        src={testImageOne}
        type="image"
        mode="2d"
        preset="website"
        style={{ height: 360 }}
        settings={{ cellSize: 5, color: true }}
      />
      <AsciiMedia
        className="ascii-test-instance ascii-test-2d-b"
        src={testImageTwo}
        type="image"
        mode="2d"
        preset="website"
        style={{ height: 360 }}
        settings={{ cellSize: 9, color: false, invert: true }}
      />
      <AsciiMedia
        className="ascii-test-instance ascii-test-3d"
        mode="3d"
        preset="website"
        autoRotate={false}
        style={{ height: 360 }}
      />
    </main>
  )
}
