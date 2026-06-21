"use client"

import {
  OrbitControls,
  PerspectiveCamera,
  useGLTF,
  useVideoTexture,
} from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { EffectComposer } from "@react-three/postprocessing"
import type { CSSProperties, ErrorInfo, ReactNode, RefObject } from "react"
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  Box3,
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearFilter,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Texture,
} from "three"
import {
  AsciiEffect,
  type AsciiEffectImpl,
  type AsciiStyle,
  type PostFxOptions,
} from "./ascii-effect"

export type AsciiMediaType = "image" | "gif" | "video" | "model"
export type AsciiMediaFrameloop = "auto" | "always" | "demand"
export type AsciiMediaMode = "auto" | "2d" | "3d"
export type AsciiMediaPreset = "website" | "playground" | "custom"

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
  mode?: AsciiMediaMode
  preset?: AsciiMediaPreset
  frameloop?: AsciiMediaFrameloop
  multisampling?: number
  maxTextureSize?: number
  animated?: boolean
  pauseWhenOffscreen?: boolean
  fallback?: ReactNode
  errorFallback?: ReactNode
  onError?: (error: Error) => void
  video?: {
    muted?: boolean
    loop?: boolean
    autoPlay?: boolean
    playsInline?: boolean
  }
}

type ResolvedAsciiMediaPreset = {
  dpr: number | [number, number]
  frameloop: AsciiMediaFrameloop
  multisampling: number
  maxTextureSize: number
  pauseWhenOffscreen: boolean
  animated: boolean
}

const asciiMediaPresets: Record<AsciiMediaPreset, ResolvedAsciiMediaPreset> = {
  website: {
    dpr: [1, 1.5],
    frameloop: "auto",
    multisampling: 0,
    maxTextureSize: 2048,
    pauseWhenOffscreen: true,
    animated: false,
  },
  playground: {
    dpr: [1.5, 2],
    frameloop: "auto",
    multisampling: 2,
    maxTextureSize: 2048,
    pauseWhenOffscreen: false,
    animated: false,
  },
  custom: {
    dpr: [1, 1.5],
    frameloop: "auto",
    multisampling: 0,
    maxTextureSize: 2048,
    pauseWhenOffscreen: false,
    animated: false,
  },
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

function getPlaneSize(
  viewportWidth: number,
  viewportHeight: number,
  aspect: number,
  fit: "contain" | "cover"
) {
  const maxWidth = viewportWidth * 0.98
  const maxHeight = viewportHeight * 0.98
  const containWidth =
    aspect >= maxWidth / maxHeight ? maxWidth : maxHeight * aspect
  const containHeight =
    aspect >= maxWidth / maxHeight ? maxWidth / aspect : maxHeight
  const coverWidth =
    aspect >= maxWidth / maxHeight ? maxHeight * aspect : maxWidth
  const coverHeight =
    aspect >= maxWidth / maxHeight ? maxHeight : maxWidth / aspect

  return fit === "cover"
    ? { width: coverWidth, height: coverHeight }
    : { width: containWidth, height: containHeight }
}

function configureTexture(texture: Texture) {
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.wrapS = ClampToEdgeWrapping
  texture.wrapT = ClampToEdgeWrapping
}

function DemoMesh({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady()
  }, [onReady])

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

function DefaultLoadingFallback() {
  return (
    <mesh>
      <icosahedronGeometry args={[1.4, 1]} />
      <meshStandardMaterial color="#f3f0e8" wireframe />
    </mesh>
  )
}

function DefaultErrorFallback() {
  return (
    <mesh>
      <boxGeometry args={[2.2, 1.25, 0.12]} />
      <meshBasicMaterial color="#7f1d1d" wireframe />
    </mesh>
  )
}

type MediaErrorBoundaryProps = {
  fallback: ReactNode
  onError?: (error: Error) => void
  children: ReactNode
}

type MediaErrorBoundaryState = {
  error: Error | null
}

class MediaErrorBoundary extends Component<
  MediaErrorBoundaryProps,
  MediaErrorBoundaryState
> {
  state: MediaErrorBoundaryState = {
    error: null,
  }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, _errorInfo: ErrorInfo) {
    this.props.onError?.(error)
  }

  componentDidUpdate(previousProps: MediaErrorBoundaryProps) {
    if (previousProps.children !== this.props.children && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return this.props.fallback
    }

    return this.props.children
  }
}

function TexturedPlane({
  texture,
  aspect,
  fit,
}: {
  texture: Texture
  aspect: number
  fit: "contain" | "cover"
}) {
  const { viewport } = useThree()
  const { width, height } = getPlaneSize(
    viewport.width,
    viewport.height,
    aspect,
    fit
  )

  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

function ImagePlane({
  src,
  fit,
  maxTextureSize,
  onReady,
  onError,
  fallback,
}: {
  src: string
  fit: "contain" | "cover"
  maxTextureSize: number
  onReady: () => void
  onError: (error: Error) => void
  fallback: ReactNode
}) {
  const [aspect, setAspect] = useState(16 / 9)
  const [texture, setTexture] = useState<Texture | null>(null)

  useEffect(() => {
    if (typeof document === "undefined") {
      return
    }

    let disposed = false
    let nextTexture: CanvasTexture | null = null
    let reportedError = false
    const reportError = () => {
      if (!disposed && !reportedError) {
        reportedError = true
        onError(new Error(`Could not load image: ${src}`))
      }
    }
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => {
      if (disposed) {
        return
      }

      const scale = Math.min(
        1,
        maxTextureSize / Math.max(image.naturalWidth, image.naturalHeight)
      )
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext("2d")

      if (!context) {
        reportError()
        return
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      nextTexture = new CanvasTexture(canvas)
      configureTexture(nextTexture)
      setAspect(image.naturalWidth / image.naturalHeight)
      setTexture(nextTexture)
      onReady()
    }
    image.onerror = reportError
    image.src = src
    void image.decode?.().catch(reportError)

    return () => {
      disposed = true
      image.onload = null
      image.onerror = null
      nextTexture?.dispose()
    }
  }, [maxTextureSize, onError, onReady, src])

  if (!texture) {
    return fallback
  }

  return <TexturedPlane texture={texture} aspect={aspect} fit={fit} />
}

function GifPlane({
  src,
  fit,
  maxTextureSize,
  onReady,
  onError,
  fallback,
  isVisible,
}: {
  src: string
  fit: "contain" | "cover"
  maxTextureSize: number
  onReady: () => void
  onError: (error: Error) => void
  fallback: ReactNode
  isVisible: boolean
}) {
  const imageRef = useRef<HTMLImageElement | null>(null)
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
    configureTexture(nextTexture)
    return nextTexture
  }, [canvas])

  useEffect(() => {
    if (!canvas || !texture) {
      return
    }

    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => {
      const scale = Math.min(
        1,
        maxTextureSize / Math.max(image.naturalWidth, image.naturalHeight)
      )
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      setAspect(image.naturalWidth / image.naturalHeight)
      setReady(true)
      onReady()
    }
    image.onerror = () => {
      onError(new Error(`Could not load GIF: ${src}`))
    }
    image.src = src
    imageRef.current = image

    return () => {
      image.onload = null
      image.onerror = null
      imageRef.current = null
      setReady(false)
    }
  }, [canvas, maxTextureSize, onError, onReady, src, texture])

  useEffect(() => {
    return () => {
      texture?.dispose()
    }
  }, [texture])

  useFrame(() => {
    const image = imageRef.current
    const context = canvas?.getContext("2d")

    if (!isVisible || !ready || !image || !canvas || !context || !texture) {
      return
    }

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    texture.needsUpdate = true
  })

  if (!texture) {
    return fallback
  }

  return <TexturedPlane texture={texture} aspect={aspect} fit={fit} />
}

function VideoPlane({
  src,
  fit,
  videoOptions,
  onReady,
  isVisible,
}: {
  src: string
  fit: "contain" | "cover"
  videoOptions: Required<NonNullable<AsciiMediaProps["video"]>>
  onReady: () => void
  isVisible: boolean
}) {
  const texture = useVideoTexture(src, {
    muted: videoOptions.muted,
    loop: videoOptions.loop,
    start: videoOptions.autoPlay,
    playsInline: videoOptions.playsInline,
    crossOrigin: "anonymous",
    unsuspend: "loadedmetadata",
  })
  const [aspect, setAspect] = useState(16 / 9)

  useEffect(() => {
    configureTexture(texture)

    const video = texture.image as HTMLVideoElement
    const updateAspect = () => {
      if (video.videoWidth && video.videoHeight) {
        setAspect(video.videoWidth / video.videoHeight)
      }
      onReady()
    }

    updateAspect()
    video.addEventListener("loadedmetadata", updateAspect)
    video.addEventListener("resize", updateAspect)
    return () => {
      video.removeEventListener("loadedmetadata", updateAspect)
      video.removeEventListener("resize", updateAspect)
    }
  }, [onReady, texture])

  useEffect(() => {
    const video = texture.image as HTMLVideoElement

    if (isVisible && videoOptions.autoPlay) {
      void video.play().catch(() => undefined)
      return
    }

    video.pause()
  }, [isVisible, texture, videoOptions.autoPlay])

  return <TexturedPlane texture={texture} aspect={aspect} fit={fit} />
}

function ModelAsset({ src, onReady }: { src: string; onReady: () => void }) {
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

  useEffect(() => {
    onReady()
  }, [onReady, preparedScene])

  return <primitive object={preparedScene} />
}

function SceneAsset({
  src,
  type,
  fit,
  videoOptions,
  maxTextureSize,
  onReady,
  onError,
  fallback,
  isVisible,
}: {
  src?: string | null
  type?: AsciiMediaType
  fit: "contain" | "cover"
  videoOptions: Required<NonNullable<AsciiMediaProps["video"]>>
  maxTextureSize: number
  onReady: () => void
  onError: (error: Error) => void
  fallback: ReactNode
  isVisible: boolean
}) {
  const { invalidate } = useThree()
  const handleReady = useCallback(() => {
    onReady()
    invalidate()
  }, [invalidate, onReady])

  if (!src || !type) {
    return <DemoMesh onReady={handleReady} />
  }

  if (type === "model") {
    return <ModelAsset src={src} onReady={handleReady} />
  }

  if (type === "video") {
    return (
      <VideoPlane
        src={src}
        fit={fit}
        videoOptions={videoOptions}
        onReady={handleReady}
        isVisible={isVisible}
      />
    )
  }

  if (type === "gif") {
    return (
      <GifPlane
        src={src}
        fit={fit}
        maxTextureSize={maxTextureSize}
        onReady={handleReady}
        onError={onError}
        fallback={fallback}
        isVisible={isVisible}
      />
    )
  }

  return (
    <ImagePlane
      src={src}
      fit={fit}
      maxTextureSize={maxTextureSize}
      onReady={handleReady}
      onError={onError}
      fallback={fallback}
    />
  )
}

function DemandInvalidator({
  enabled,
  deps,
}: {
  enabled: boolean
  deps: readonly unknown[]
}) {
  const { invalidate } = useThree()

  useEffect(() => {
    if (enabled) {
      invalidate()
    }
  }, [enabled, invalidate, deps])

  return null
}

function MouseTracker({
  effectRef,
  invalidateOnMove,
}: {
  effectRef: RefObject<AsciiEffectImpl | null>
  invalidateOnMove: boolean
}) {
  const { gl, invalidate, size } = useThree()

  useEffect(() => {
    effectRef.current?.setSize(size.width, size.height)
    invalidate()
  }, [effectRef, invalidate, size.height, size.width])

  useEffect(() => {
    const canvas = gl.domElement
    const handleMouseMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      effectRef.current?.setMousePosition(
        new Vector2(event.clientX - rect.left, rect.height - (event.clientY - rect.top))
      )

      if (invalidateOnMove) {
        invalidate()
      }
    }

    canvas.addEventListener("mousemove", handleMouseMove)
    return () => canvas.removeEventListener("mousemove", handleMouseMove)
  }, [effectRef, gl.domElement, invalidate, invalidateOnMove])

  return null
}

function resolveFrameloop({
  frameloop,
  type,
  autoRotate,
  animated,
}: {
  frameloop: AsciiMediaFrameloop
  type?: AsciiMediaType
  autoRotate: boolean
  animated: boolean
}) {
  if (frameloop !== "auto") {
    return frameloop
  }

  return type === "video" || type === "gif" || autoRotate || animated
    ? "always"
    : "demand"
}

function resolveMode({
  mode,
  src,
  type,
}: {
  mode: AsciiMediaMode
  src?: string | null
  type?: AsciiMediaType
}) {
  if (mode !== "auto") {
    return mode
  }

  return !src || !type || type === "model" ? "3d" : "2d"
}

function SceneControls({ autoRotate }: { autoRotate: boolean }) {
  const { invalidate } = useThree()

  return (
    <OrbitControls
      autoRotate={autoRotate}
      enableDamping
      enablePan={false}
      minDistance={2.3}
      maxDistance={12}
      onChange={() => invalidate()}
    />
  )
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
  enableControls = true,
  autoRotate = false,
  fit = "contain",
  mode = "auto",
  preset = "website",
  dpr,
  frameloop,
  multisampling,
  maxTextureSize,
  animated,
  pauseWhenOffscreen,
  fallback,
  errorFallback,
  onError,
  video,
}: AsciiMediaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const effectRef = useRef<AsciiEffectImpl | null>(null)
  const [isVisible, setIsVisible] = useState(true)
  const [assetError, setAssetError] = useState<Error | null>(null)
  const resolution = useMemo(() => new Vector2(1920, 1080), [])
  const mousePos = useMemo(() => new Vector2(0, 0), [])
  const mergedSettings = useMemo(() => createAsciiSettings(settings), [settings])
  const presetOptions = asciiMediaPresets[preset]
  const resolvedDpr = dpr ?? presetOptions.dpr
  const resolvedMultisampling = multisampling ?? presetOptions.multisampling
  const resolvedMaxTextureSize = maxTextureSize ?? presetOptions.maxTextureSize
  const resolvedAnimated = animated ?? presetOptions.animated
  const resolvedPauseWhenOffscreen =
    pauseWhenOffscreen ?? presetOptions.pauseWhenOffscreen
  const loadingFallback = fallback ?? <DefaultLoadingFallback />
  const mediaErrorFallback = errorFallback ?? <DefaultErrorFallback />
  const videoOptions = useMemo(
    () => ({
      muted: video?.muted ?? true,
      loop: video?.loop ?? true,
      autoPlay: video?.autoPlay ?? true,
      playsInline: video?.playsInline ?? true,
    }),
    [video?.autoPlay, video?.loop, video?.muted, video?.playsInline]
  )
  const resolvedMode = resolveMode({ mode, src, type })
  const resolvedFrameloop = resolveFrameloop({
    frameloop: frameloop ?? presetOptions.frameloop,
    type,
    autoRotate: Boolean(resolvedMode === "3d" && autoRotate),
    animated: resolvedAnimated,
  })
  const canvasFrameloop =
    resolvedPauseWhenOffscreen && !isVisible ? "never" : resolvedFrameloop
  const isDemandMode = resolvedFrameloop === "demand"
  const controlsEnabled = enableControls && resolvedMode === "3d"
  const shouldInvalidateOnMouseMove =
    isDemandMode && Boolean(mergedSettings.postfx.mouseGlowEnabled)
  const handleAssetReady = useCallback(() => undefined, [])
  const handleAssetError = useCallback(
    (error: Error) => {
      setAssetError(error)
      onError?.(error)
    },
    [onError]
  )

  const invalidateDeps = [
    src,
    type,
    fit,
    background,
    cameraFov,
    cameraPosition.join(","),
    controlsEnabled,
    autoRotate,
    resolvedMode,
    resolvedMultisampling,
    resolvedMaxTextureSize,
    mergedSettings,
  ]

  useEffect(() => {
    setAssetError(null)
  }, [src, type])

  useEffect(() => {
    if (!resolvedPauseWhenOffscreen) {
      setIsVisible(true)
      return
    }

    const container = containerRef.current

    if (!container || typeof IntersectionObserver === "undefined") {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting)
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [resolvedPauseWhenOffscreen])

  return (
    <div
      ref={containerRef}
      className={className}
      style={style}
      data-ascii-mode={resolvedMode}
      data-ascii-preset={preset}
      data-ascii-controls={controlsEnabled ? "enabled" : "disabled"}
      data-ascii-frameloop={canvasFrameloop}
      data-ascii-visible={isVisible ? "true" : "false"}
      data-ascii-error={assetError ? "true" : "false"}
    >
      <Canvas
        className="ascii-media-canvas"
        dpr={resolvedDpr}
        frameloop={canvasFrameloop}
        shadows
      >
        <PerspectiveCamera makeDefault position={cameraPosition} fov={cameraFov} />
        <MouseTracker
          effectRef={effectRef}
          invalidateOnMove={shouldInvalidateOnMouseMove}
        />
        <DemandInvalidator enabled={isDemandMode} deps={invalidateDeps} />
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

        {assetError ? (
          mediaErrorFallback
        ) : (
          <MediaErrorBoundary
            fallback={mediaErrorFallback}
            onError={handleAssetError}
          >
            <Suspense fallback={loadingFallback}>
              <SceneAsset
                src={src}
                type={type}
                fit={fit}
                videoOptions={videoOptions}
                maxTextureSize={resolvedMaxTextureSize}
                onReady={handleAssetReady}
                onError={handleAssetError}
                fallback={loadingFallback}
                isVisible={isVisible}
              />
            </Suspense>
          </MediaErrorBoundary>
        )}

        {controlsEnabled ? <SceneControls autoRotate={autoRotate} /> : null}

        <EffectComposer multisampling={resolvedMultisampling}>
          <AsciiEffect
            ref={effectRef}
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
