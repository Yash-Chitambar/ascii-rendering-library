# ASCII Rendering Library

A React and Three.js renderer for turning images, GIFs, videos, and GLTF/GLB models into stylized ASCII art with configurable post-processing effects.

This repo is currently optimized for internal use on a personal website. The playground stays in the app, while the reusable API is exported from `components/ascii.ts`.

## Features

- **Multi-format media support** — render images, GIFs, videos, and GLTF/GLB models.
- **Website-safe defaults** — low DPR, low MSAA, capped textures, demand rendering, and offscreen pausing.
- **Explicit 2D/3D modes** — flat media does not get orbit controls; model/demo scenes can stay interactive.
- **Post-processing effects** — scanlines, vignette, CRT curvature, chromatic aberration, noise, wave distortion, glitch, and more.
- **Playground** — drag-and-drop media upload with live ASCII controls.

## Getting Started

```bash
git clone https://github.com/Yash-Chitambar/ascii-rendering-library.git
cd ascii-rendering-library
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the playground.

## Personal Website Usage

Import from the stable local barrel:

```tsx
import { AsciiMedia } from "@/components/ascii"

export function HeroAscii() {
  return (
    <AsciiMedia
      src="/hero.jpg"
      type="image"
      preset="website"
      mode="2d"
      fit="cover"
      style={{ height: 420 }}
    />
  )
}
```

Existing usage still works:

```tsx
<AsciiMedia src="/sample.jpg" type="image" />
```

## Presets

| Preset | Use case |
| --- | --- |
| `website` | Default. Conservative settings for personal-site embeds. |
| `playground` | Richer preview settings for tuning and experimentation. |
| `custom` | Minimal defaults when you want to provide every performance choice yourself. |

`website` defaults to `frameloop="auto"`, `dpr={[1, 1.5]}`, `multisampling={0}`, `maxTextureSize={2048}`, and `pauseWhenOffscreen={true}`.

## 2D vs 3D Modes

`mode="auto"` maps images, GIFs, and videos to 2D, and maps models or the default demo scene to 3D.

```tsx
<AsciiMedia src="/clip.mp4" type="video" mode="2d" />
<AsciiMedia src="/model.glb" type="model" mode="3d" enableControls />
```

2D mode disables orbit controls so dragging the cursor will not move a flat image, video, or GIF. 3D mode keeps orbit controls available for models and the demo scene.

## Loading And Errors

Media failures render an error fallback instead of leaving a blank canvas.

```tsx
<AsciiMedia
  src="/portrait.jpg"
  type="image"
  fallback={
    <mesh>
      <icosahedronGeometry args={[1, 1]} />
      <meshBasicMaterial color="#e5e7eb" wireframe />
    </mesh>
  }
  errorFallback={
    <mesh>
      <boxGeometry args={[2, 1, 0.1]} />
      <meshBasicMaterial color="#dc2626" wireframe />
    </mesh>
  }
  onError={(error) => console.error(error)}
/>
```

`fallback` and `errorFallback` are rendered inside the React Three Fiber canvas, so pass Three/R3F nodes rather than DOM elements.

Give the wrapper a definite height, either through a class or inline style, so the WebGL canvas can measure and mount correctly.

## Media Gotchas

- **Images** are cheapest. They upload once and can render on demand.
- **Videos** use `VideoTexture`; browser autoplay usually requires `muted` and `playsInline`.
- **GIFs** are canvas-backed and more expensive because frames must be redrawn.
- **Models** are 3D scenes and may need continuous rendering when controls or animation are enabled.
- **Animated post FX** should use `animated` or `frameloop="always"` explicitly.

## Components

| Component | Description |
| --- | --- |
| `AsciiEffect` | Core post-processing effect applied to a Three.js scene. |
| `AsciiMedia` | Canvas wrapper that loads and renders media with ASCII styling. |
| `AsciiPlayground` | Full demo UI with upload, presets, and effect controls. |

## Test Commands

```bash
npm run build
npm run smoke
```

## License

Private — all rights reserved.
