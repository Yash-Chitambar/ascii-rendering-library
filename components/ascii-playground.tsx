"use client"

import type { ChangeEvent, DragEvent } from "react"
import { useEffect, useRef, useState } from "react"
import {
  AsciiMedia,
  type AsciiMediaType,
  type AsciiMediaSettings,
} from "./ascii-media"
import type { AsciiStyle } from "./ascii-effect"

type PlaygroundSource = {
  type?: AsciiMediaType
  name: string
  src: string | null
}

type PlaygroundSettings = {
  cellSize: number
  style: AsciiStyle
  color: boolean
  invert: boolean
  colorPalette: number
  scanlineIntensity: number
  curvature: number
  noiseIntensity: number
  contrastAdjust: number
  brightnessAdjust: number
  aberrationStrength: number
  mouseGlowEnabled: boolean
  vignetteIntensity: number
}

const defaultSettings: PlaygroundSettings = {
  cellSize: 4,
  style: "dense",
  color: true,
  invert: false,
  colorPalette: 0,
  scanlineIntensity: 0.04,
  curvature: 0.02,
  noiseIntensity: 0.015,
  contrastAdjust: 1.18,
  brightnessAdjust: 0.02,
  aberrationStrength: 0.0008,
  mouseGlowEnabled: false,
  vignetteIntensity: 0.16,
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <label className="control-row">
      <span>
        {label}
        <strong>{value.toFixed(step < 0.01 ? 3 : step < 0.1 ? 2 : 1)}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="toggle-row">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}

function toAsciiSettings(settings: PlaygroundSettings): AsciiMediaSettings {
  return {
    cellSize: settings.cellSize,
    style: settings.style,
    color: settings.color,
    invert: settings.invert,
    postfx: {
      scanlineIntensity: settings.scanlineIntensity,
      scanlineCount: 320,
      targetFPS: 0,
      jitterIntensity: 0,
      jitterSpeed: 1,
      mouseGlowEnabled: settings.mouseGlowEnabled,
      mouseGlowRadius: 180,
      mouseGlowIntensity: 0.3,
      vignetteIntensity: settings.vignetteIntensity,
      vignetteRadius: 1.55,
      colorPalette: settings.colorPalette,
      curvature: settings.curvature,
      aberrationStrength: settings.aberrationStrength,
      noiseIntensity: settings.noiseIntensity,
      noiseScale: 180,
      noiseSpeed: 0.35,
      waveAmplitude: 0,
      waveFrequency: 10,
      waveSpeed: 1,
      glitchIntensity: 0,
      glitchFrequency: 0,
      brightnessAdjust: settings.brightnessAdjust,
      contrastAdjust: settings.contrastAdjust,
    },
  }
}

export function AsciiPlayground() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<PlaygroundSettings>(defaultSettings)
  const [source, setSource] = useState<PlaygroundSource>({
    name: "Demo torus knot",
    src: null,
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (source.src?.startsWith("blob:")) {
        URL.revokeObjectURL(source.src)
      }
    }
  }, [source])

  const updateSetting = <Key extends keyof PlaygroundSettings>(
    key: Key,
    value: PlaygroundSettings[Key]
  ) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  const handleFileSelect = (file: File | null) => {
    if (!file) {
      return
    }

    const lowerName = file.name.toLowerCase()
    const isGif = file.type === "image/gif" || lowerName.endsWith(".gif")
    const isImage = file.type.startsWith("image/") && !isGif
    const isVideo = file.type.startsWith("video/")
    const isModel = lowerName.endsWith(".glb") || lowerName.endsWith(".gltf")

    if (!isImage && !isGif && !isVideo && !isModel) {
      setError("Use an image, GIF, video, .glb, or .gltf file.")
      setSettingsOpen(true)
      return
    }

    setError(null)
    const nextSrc = URL.createObjectURL(file)

    setSource((prev) => {
      if (prev.src?.startsWith("blob:")) {
        URL.revokeObjectURL(prev.src)
      }

      return {
        type: isGif ? "gif" : isImage ? "image" : isVideo ? "video" : "model",
        name: file.name,
        src: nextSrc,
      }
    })
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(event.target.files?.[0] ?? null)
    event.target.value = ""
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    handleFileSelect(event.dataTransfer.files?.[0] ?? null)
  }

  const resetSource = () => {
    setError(null)
    setSource((prev) => {
      if (prev.src?.startsWith("blob:")) {
        URL.revokeObjectURL(prev.src)
      }

      return {
        name: "Demo torus knot",
        src: null,
      }
    })
  }

  return (
    <main
      className="ascii-stage"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <AsciiMedia
        className="ascii-render"
        src={source.src}
        type={source.type}
        settings={toAsciiSettings(settings)}
        preset="playground"
      />

      <div className="stage-topbar">
        <div className="stage-title">
          <span>ASCII Viewer</span>
          <strong>{source.name}</strong>
        </div>
        <div className="stage-actions">
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            Upload
          </button>
          <button type="button" onClick={() => setSettingsOpen(true)}>
            Settings
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*,.glb,.gltf,model/gltf-binary,model/gltf+json"
        onChange={handleInputChange}
        hidden
      />

      <button
        className="drop-hint"
        type="button"
        onClick={() => fileInputRef.current?.click()}
      >
        Drop media anywhere or click to choose
      </button>

      <aside className={`settings-drawer ${settingsOpen ? "is-open" : ""}`}>
        <div className="drawer-header">
          <div>
            <span>Controls</span>
            <h2>ASCII settings</h2>
          </div>
          <button type="button" onClick={() => setSettingsOpen(false)}>
            Close
          </button>
        </div>

        <div className="drawer-section">
          <h3>Media</h3>
          <button
            className="wide-button"
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            Choose image, GIF, video, or GLB
          </button>
          <button className="wide-button secondary" type="button" onClick={resetSource}>
            Reset demo scene
          </button>
          <p className="drawer-meta">{source.name}</p>
          {error ? <p className="drawer-error">{error}</p> : null}
        </div>

        <div className="drawer-section">
          <h3>Detail</h3>
          <Slider
            label="Cell size"
            value={settings.cellSize}
            min={2}
            max={14}
            step={1}
            onChange={(value) => updateSetting("cellSize", value)}
          />
          <label className="control-row">
            <span>Character style</span>
            <select
              value={settings.style}
              onChange={(event) =>
                updateSetting("style", event.target.value as AsciiStyle)
              }
            >
              <option value="dense">Dense</option>
              <option value="standard">Standard</option>
              <option value="minimal">Minimal</option>
              <option value="blocks">Blocks</option>
            </select>
          </label>
          <Slider
            label="Contrast"
            value={settings.contrastAdjust}
            min={0.55}
            max={2.2}
            step={0.05}
            onChange={(value) => updateSetting("contrastAdjust", value)}
          />
          <Slider
            label="Brightness"
            value={settings.brightnessAdjust}
            min={-0.4}
            max={0.45}
            step={0.01}
            onChange={(value) => updateSetting("brightnessAdjust", value)}
          />
        </div>

        <div className="drawer-section">
          <h3>Post FX</h3>
          <Toggle
            label="Use source color"
            checked={settings.color}
            onChange={(value) => updateSetting("color", value)}
          />
          <Toggle
            label="Invert brightness"
            checked={settings.invert}
            onChange={(value) => updateSetting("invert", value)}
          />
          <Toggle
            label="Mouse glow"
            checked={settings.mouseGlowEnabled}
            onChange={(value) => updateSetting("mouseGlowEnabled", value)}
          />
          <label className="control-row">
            <span>Palette</span>
            <select
              value={settings.colorPalette}
              onChange={(event) =>
                updateSetting("colorPalette", Number(event.target.value))
              }
            >
              <option value={0}>Original</option>
              <option value={1}>Green</option>
              <option value={2}>Amber</option>
              <option value={3}>Cyan</option>
              <option value={4}>Blue</option>
            </select>
          </label>
          <Slider
            label="Scanlines"
            value={settings.scanlineIntensity}
            min={0}
            max={0.45}
            step={0.01}
            onChange={(value) => updateSetting("scanlineIntensity", value)}
          />
          <Slider
            label="Vignette"
            value={settings.vignetteIntensity}
            min={0}
            max={0.8}
            step={0.01}
            onChange={(value) => updateSetting("vignetteIntensity", value)}
          />
          <Slider
            label="Curvature"
            value={settings.curvature}
            min={0}
            max={0.22}
            step={0.01}
            onChange={(value) => updateSetting("curvature", value)}
          />
          <Slider
            label="Noise"
            value={settings.noiseIntensity}
            min={0}
            max={0.18}
            step={0.005}
            onChange={(value) => updateSetting("noiseIntensity", value)}
          />
          <Slider
            label="Chromatic shift"
            value={settings.aberrationStrength}
            min={0}
            max={0.01}
            step={0.0005}
            onChange={(value) => updateSetting("aberrationStrength", value)}
          />
        </div>
      </aside>

      {settingsOpen ? (
        <button
          className="drawer-scrim"
          type="button"
          aria-label="Close settings"
          onClick={() => setSettingsOpen(false)}
        />
      ) : null}
    </main>
  )
}
