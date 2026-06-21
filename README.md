# ASCII Rendering Library

A React and Three.js library for rendering images, GIFs, videos, and 3D models as stylized ASCII art with configurable post-processing effects.

Built with Next.js, React Three Fiber, and a custom GLSL shader pipeline.

## Features

- **Multi-format media support** — render images, GIFs, videos, and GLTF/GLB models
- **ASCII styles** — switch between dense, classic, and block character sets
- **Live controls** — adjust cell size, color, invert, and fit in real time
- **Post-processing effects** — scanlines, vignette, CRT curvature, chromatic aberration, noise, wave distortion, glitch, and more
- **Interactive playground** — drag-and-drop media upload with a full settings panel
- **Composable components** — use the effect standalone or through the ready-made `AsciiMedia` wrapper

## Getting Started

```bash
git clone https://github.com/Yash-Chitambar/ascii-rendering-library.git
cd ascii-rendering-library
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the playground.

## Components

| Component | Description |
|-----------|-------------|
| `AsciiEffect` | Core post-processing effect applied to a Three.js scene |
| `AsciiMedia` | Canvas wrapper that loads and renders media with ASCII styling |
| `AsciiPlayground` | Full demo UI with upload, presets, and effect controls |

## Example

```tsx
import { AsciiMedia } from "@/components/ascii-media"

export default function Demo() {
  return (
    <AsciiMedia
      src="/sample.jpg"
      type="image"
      settings={{
        cellSize: 4,
        style: "dense",
        color: true,
        invert: false,
      }}
    />
  )
}
```

## Tech Stack

- [Next.js](https://nextjs.org/)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber)
- [@react-three/drei](https://github.com/pmndrs/drei)
- [@react-three/postprocessing](https://github.com/pmndrs/react-postprocessing)
- [Three.js](https://threejs.org/)

## License

Private — all rights reserved.
