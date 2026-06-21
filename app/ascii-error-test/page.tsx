"use client"

import { AsciiMedia } from "@/components/ascii"

function ErrorMesh() {
  return (
    <mesh name="ascii-test-error-fallback">
      <boxGeometry args={[2.2, 1.2, 0.1]} />
      <meshBasicMaterial color="#dc2626" wireframe />
    </mesh>
  )
}

export default function AsciiErrorTestPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#020617", padding: 16 }}>
      <AsciiMedia
        className="ascii-test-error"
        src="data:image/png;base64,this-is-not-a-valid-image"
        type="image"
        mode="2d"
        preset="website"
        style={{ height: 420 }}
        errorFallback={<ErrorMesh />}
      />
    </main>
  )
}
