"use client"

import {
  OrbitControls,
  PerspectiveCamera,
  useGLTF,
} from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { EffectComposer } from "@react-three/postprocessing"
import type { CSSProperties } from "react"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import {
  Box3,
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearFilter,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three"
import { AsciiEffect, type AsciiStyle, type PostFxOptions } from "./ascii-effect"

export type AsciiMediaType = "image" | "gif" | "video" | "model"

export type AsciiMediaSettings = {
  cellSize: number
  style: AsciiStyle
  color: boolean
  invert: boolean
  postfx: PostFxOptions
}

export type AsciiMediaProps = {
  src?: string | null
  type?: AsciiMediaType
  settings?: Partial<AsciiMediaSettings> & {
    postfx?: PostFxOptions
  }
  className?: string
  style?: CSSProperties
  background?: string
  cameraPosition?: [number, number, number]
  cameraFov?: number
  dpr?: number | [number, number]
  enableControls?: boolean
  autoRotate?: boolean
  fit?: "contain" | "cover"
  video?: {
    muted?: boolean
    loop?: boolean
    autoPlay?: boolean
    playsInline?: boolean
  }
}

const defaultAsciiSettings: AsciiMediaSettings = {
  cellSize: 4,
  style: "dense",
  color: true,
  invert: false,
  postfx: {
    scanlineIntensity: 0.04,
    scanlineCount: 320,
    targetFPS: 0,
    jitterIntensity: 0,
    jitterSpeed: 1,
    mouseGlowEnabled: false,
    mouseGlowRadius: 180,
    mouseGlowIntensity: 0.3,
    vignetteIntensity: 0.16,
    vignetteRadius: 1.55,
    colorPalette: 0,
    curvature: 0.02,
    aberrationStrength: 0.0008,
    noiseIntensity: 0.015,
    noiseScale: 180,
    noiseSpeed: 0.35,
    waveAmplitude: 0,
    waveFrequency: 10,
    waveSpeed: 1,
    glitchIntensity: 0,
    glitchFrequency: 0,
    brightnessAdjust: 0.02,
    contrastAdjust: 1.18,
  },
}

export function createAsciiSettings(
  settings: AsciiMediaProps["settings"] = {}
): AsciiMediaSettings {
  return {
    ...defaultAsciiSettings,
    ...settings,
    postfx: {
      ...defaultAsciiSettings.postfx,
      ...settings.postfx,
    },
  }
}

function DemoMesh() {
  return (
    <group scale={1.65}>
      <mesh rotation={[0.56, 0.78, 0.2]}>
        <torusKnotGeometry args={[1.12, 0.34, 280, 42]} />
        <meshStandardMaterial
          color="#ffb36b"
          emissive="#2f1307"
          roughness={0.22}
          metalness={0.18}
        />
      </mesh>
      <mesh position={[0, -1.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.55, 96]} />
        <meshStandardMaterial color="#111827" roughness={1} />
      </mesh>
    </group>
  )
}

function MediaPlane({
  src,
  type,
  fit,
  videoOptions,
}: {
  src: string
  type: Exclude<AsciiMediaType, "model">
  fit: "contain" | "cover"
  videoOptions: Required<NonNullable<AsciiMediaProps["video"]>>
}) {
  const { viewport } = useThree()
  const mediaRef = useRef<HTMLImageElement | HTMLVideoElement | null>(null)
  const [aspect, setAspect] = useState(16 / 9)
  const [ready, setReady] = useState(false)
  const canvas = useMemo(() => {
    if (typeof document === "undefined") {
      return null
    }

    const nextCanvas = document.createElement("canvas")
    nextCanvas.width = 16
    nextCanvas.height = 9
    return nextCanvas
  }, [])
  const texture = useMemo(() => {
    if (!canvas) {
      return null
    }

    const nextTexture = new CanvasTexture(canvas)
    nextTexture.colorSpace = SRGBColorSpace
    nextTexture.minFilter = LinearFilter
    nextTexture.magFilter = LinearFilter
    nextTexture.wrapS = ClampToEdgeWrapping
    nextTexture.wrapT = ClampToEdgeWrapping
    return nextTexture
  }, [canvas])

  useEffect(() => {
    if (!src || !canvas || !texture) {
      return
    }

    const syncCanvasToMedia = (mediaWidth: number, mediaHeight: number) => {
      const maxTextureEdge = 3072
      const scale = Math.min(
        1,
        maxTextureEdge / Math.max(mediaWidth, mediaHeight)
      )
      const width = Math.max(1, Math.round(mediaWidth * scale))
      const height = Math.max(1, Math.round(mediaHeight * scale))

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        texture.needsUpdate = true
      }

      setAspect(mediaWidth / mediaHeight)
    }

    setReady(false)
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height)

    if (type === "video") {
      const video = document.createElement("video")
      video.src = src
      video.crossOrigin = "anonymous"
      video.loop = videoOptions.loop
      video.muted = videoOptions.muted
      video.playsInline = videoOptions.playsInline
      video.autoplay = videoOptions.autoPlay

      const handleMetadata = () => {
        if (video.videoWidth && video.videoHeight) {
          syncCanvasToMedia(video.videoWidth, video.videoHeight)
        }
        setReady(true)
      }

      video.addEventListener("loadedmetadata", handleMetadata)
      video.addEventListener("canplay", handleMetadata)
      mediaRef.current = video

      if (videoOptions.autoPlay) {
        void video.play().catch(() => undefined)
      }

      return () => {
        video.pause()
        video.removeEventListener("loadedmetadata", handleMetadata)
        video.removeEventListener("canplay", handleMetadata)
        video.removeAttribute("src")
        video.load()
        mediaRef.current = null
      }
    }

    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => {
      if (image.naturalWidth && image.naturalHeight) {
        syncCanvasToMedia(image.naturalWidth, image.naturalHeight)
      }
      setReady(true)
    }
    image.src = src
    mediaRef.current = image

    return () => {
      image.onload = null
      mediaRef.current = null
    }
  }, [canvas, src, texture, type, videoOptions])

  useEffect(() => {
    return () => {
      texture?.dispose()
    }
  }, [texture])

  useFrame(() => {
    const media = mediaRef.current
    const context = canvas?.getContext("2d")
    if (!ready || !media || !canvas || !context || !texture) {
      return
    }

    if (media instanceof HTMLVideoElement && media.readyState < 2) {
      return
    }

    if (media instanceof HTMLImageElement && !media.complete) {
      return
    }

    context.fillStyle = "#000"
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(media, 0, 0, canvas.width, canvas.height)
    texture.needsUpdate = true
  })

  if (!texture) {
    return null
  }

  const maxWidth = viewport.width * 0.98
  const maxHeight = viewport.height * 0.98
  const containWidth =
    aspect >= maxWidth / maxHeight ? maxWidth : maxHeight * aspect
  const containHeight =
    aspect >= maxWidth / maxHeight ? maxWidth / aspect : maxHeight
  const coverWidth =
    aspect >= maxWidth / maxHeight ? maxHeight * aspect : maxWidth
  const coverHeight =
    aspect >= maxWidth / maxHeight ? maxHeight : maxWidth / aspect
  const width = fit === "cover" ? coverWidth : containWidth
  const height = fit === "cover" ? coverHeight : containHeight

  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

function ModelAsset({ src }: { src: string }) {
  const { scene } = useGLTF(src)

  const preparedScene = useMemo(() => {
    const clone = scene.clone(true)
    const box = new Box3().setFromObject(clone)
    const size = box.getSize(new Vector3())
    const center = box.getCenter(new Vector3())
    const maxAxis = Math.max(size.x, size.y, size.z) || 1
    const scale = 4.4 / maxAxis

    clone.position.sub(center)
    clone.scale.setScalar(scale)

    return clone
  }, [scene])

  return <primitive object={preparedScene} />
}

function SceneAsset({
  src,
  type,
  fit,
  videoOptions,
}: {
  src?: string | null
  type?: AsciiMediaType
  fit: "contain" | "cover"
  videoOptions: Required<NonNullable<AsciiMediaProps["video"]>>
}) {
  if (!src || !type) {
    return <DemoMesh />
  }

  if (type === "model") {
    return <ModelAsset src={src} />
  }

  return (
    <MediaPlane
      src={src}
      type={type}
      fit={fit}
      videoOptions={videoOptions}
    />
  )
}

function LoadingFallback() {
  return (
    <mesh>
      <icosahedronGeometry args={[1.4, 1]} />
      <meshStandardMaterial color="#f3f0e8" wireframe />
    </mesh>
  )
}

function MouseTracker({
  onMove,
  onResize,
}: {
  onMove: (mouse: Vector2) => void
  onResize: (resolution: Vector2) => void
}) {
  const { gl, size } = useThree()

  useEffect(() => {
    onResize(new Vector2(size.width, size.height))
  }, [onResize, size.height, size.width])

  useEffect(() => {
    const canvas = gl.domElement
    const handleMouseMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      onMove(new Vector2(event.clientX - rect.left, rect.height - (event.clientY - rect.top)))
    }

    canvas.addEventListener("mousemove", handleMouseMove)
    return () => canvas.removeEventListener("mousemove", handleMouseMove)
  }, [gl.domElement, onMove])

  return null
}

export function AsciiMedia({
  src = null,
  type,
  settings,
  className,
  style,
  background = "#080a0d",
  cameraPosition = [0, 0, 7.2],
  cameraFov = 54,
  dpr = [1.5, 2.5],
  enableControls = true,
  autoRotate = false,
  fit = "contain",
  video,
}: AsciiMediaProps) {
  const [mousePos, setMousePos] = useState(new Vector2(0, 0))
  const [resolution, setResolution] = useState(new Vector2(1920, 1080))
  const mergedSettings = createAsciiSettings(settings)
  const videoOptions = {
    muted: video?.muted ?? true,
    loop: video?.loop ?? true,
    autoPlay: video?.autoPlay ?? true,
    playsInline: video?.playsInline ?? true,
  }

  return (
    <div className={className} style={style}>
      <Canvas className="ascii-media-canvas" dpr={dpr} shadows>
        <PerspectiveCamera makeDefault position={cameraPosition} fov={cameraFov} />
        <MouseTracker onMove={setMousePos} onResize={setResolution} />
        <color attach="background" args={[background]} />
        <fog attach="fog" args={[background, 10, 19]} />

        <ambientLight intensity={1.25} />
        <hemisphereLight intensity={0.9} groundColor="#040507" />
        <spotLight
          position={[4, 6, 5]}
          angle={0.5}
          penumbra={1}
          intensity={105}
          color="#fff0d4"
        />
        <directionalLight position={[-5, 3, 4]} intensity={2.5} color="#93d4ff" />

        <Suspense fallback={<LoadingFallback />}>
          <SceneAsset
            src={src}
            type={type}
            fit={fit}
            videoOptions={videoOptions}
          />
        </Suspense>

        {enableControls ? (
          <OrbitControls
            autoRotate={autoRotate}
            enableDamping
            enablePan={false}
            minDistance={2.3}
            maxDistance={12}
          />
        ) : null}

        <EffectComposer multisampling={4}>
          <AsciiEffect
            style={mergedSettings.style}
            cellSize={mergedSettings.cellSize}
            invert={mergedSettings.invert}
            color={mergedSettings.color}
            resolution={resolution}
            mousePos={mousePos}
            postfx={mergedSettings.postfx}
          />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
