"use client"

import { useCallback, useEffect, useRef } from "react"
import {
  LAMBDA_MAX,
  LAMBDA_MIN,
  planckIntensity,
  wavelengthToRGB,
  type ElementKey,
  type SpectralLine,
} from "@/lib/spectroscopy"

interface SpectrumCanvasProps {
  lines: SpectralLine[]
  temperature: number
  height?: number
  showScale?: boolean
  highlightedElement?: ElementKey | null
}

// Vibrant neon highlight colors per element — very bright and saturated
const HIGHLIGHT_COLORS: Record<ElementKey, [number, number, number]> = {
  H: [255, 60, 60],   // red
  He: [255, 180, 40], // orange
  Ca: [40, 180, 255], // cyan-blue
  Na: [255, 200, 20], // gold
  Fe: [170, 120, 255],// purple
  Mg: [40, 255, 120], // green
  Ti: [255, 100, 220],// pink
  Li: [255, 80, 80],  // red-orange
  Ba: [100, 220, 255],// light blue
  Sr: [180, 140, 255],// violet
  O: [80, 255, 200],  // mint
  Si: [255, 220, 80], // yellow
  C: [255, 130, 180], // rose
  N: [130, 200, 255], // sky blue
}

export function SpectrumCanvas({
  lines,
  temperature,
  height = 150,
  showScale = true,
  highlightedElement,
}: SpectrumCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const dpr = window.devicePixelRatio || 1
    const cssWidth = container.clientWidth
    const cssHeight = height

    canvas.width = Math.floor(cssWidth * dpr)
    canvas.height = Math.floor(cssHeight * dpr)
    canvas.style.width = `${cssWidth}px`
    canvas.style.height = `${cssHeight}px`

    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssWidth, cssHeight)

    const wavelengthToX = (wl: number) => ((wl - LAMBDA_MIN) / (LAMBDA_MAX - LAMBDA_MIN)) * cssWidth

    // Precompute blackbody continuum brightness profile (normalized).
    let maxIntensity = 0
    const continuum: number[] = []
    for (let x = 0; x < cssWidth; x++) {
      const wl = LAMBDA_MIN + (x / cssWidth) * (LAMBDA_MAX - LAMBDA_MIN)
      const v = planckIntensity(wl, temperature)
      continuum.push(v)
      if (v > maxIntensity) maxIntensity = v
    }

    if (highlightedElement) {
      // ============================================================
      // HIGHLIGHT MODE: show ONLY the selected element's absorption lines
      // on a full-brightness continuum. Other lines are removed entirely.
      // ============================================================

      const highlightAbsorption = new Float32Array(cssWidth)

      for (const line of lines) {
        if (line.elementKey !== highlightedElement) continue
        if (line.observedWavelength < LAMBDA_MIN - 5 || line.observedWavelength > LAMBDA_MAX + 5) continue
        const cx = wavelengthToX(line.observedWavelength)
        const sigmaPx = Math.max(0.8, (line.width / (LAMBDA_MAX - LAMBDA_MIN)) * cssWidth)
        const reach = Math.ceil(sigmaPx * 4)
        for (let dx = -reach; dx <= reach; dx++) {
          const x = Math.round(cx + dx)
          if (x < 0 || x >= cssWidth) continue
          const g = Math.exp(-(dx * dx) / (2 * sigmaPx * sigmaPx))
          highlightAbsorption[x] = Math.min(1, highlightAbsorption[x] + line.depth * g)
        }
      }

      // 1) Draw full-bright continuum (no absorption — clean slate)
      for (let x = 0; x < cssWidth; x++) {
        const wl = LAMBDA_MIN + (x / cssWidth) * (LAMBDA_MAX - LAMBDA_MIN)
        const [r, g, b] = wavelengthToRGB(wl)
        const cont = Math.pow(continuum[x] / maxIntensity, 0.3)
        const brightness = 0.3 + 0.7 * cont
        ctx.fillStyle = `rgb(${Math.round(r * brightness)}, ${Math.round(g * brightness)}, ${Math.round(b * brightness)})`
        ctx.fillRect(x, 0, 1, cssHeight)
      }

      // 2) Draw deep black absorption dips for the highlighted element only
      for (let x = 0; x < cssWidth; x++) {
        if (highlightAbsorption[x] <= 0.001) continue
        const alpha = Math.min(0.92, highlightAbsorption[x] * 0.9)
        ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`
        ctx.fillRect(x, 0, 1, cssHeight)
      }

      // 3) Draw neon glow halos around the absorption lines on top (additive blending for vividness)
      const [glowR, glowG, glowB] = HIGHLIGHT_COLORS[highlightedElement]
      ctx.globalCompositeOperation = "lighter"
      for (let x = 0; x < cssWidth; x++) {
        if (highlightAbsorption[x] <= 0.001) continue
        // Glow brighter at edges -> use gradient from absorption array
        const glowAlpha = highlightAbsorption[x] * 0.55
        ctx.fillStyle = `rgba(${glowR}, ${glowG}, ${glowB}, ${glowAlpha})`
        ctx.fillRect(x, 0, 1, cssHeight)
      }
      ctx.globalCompositeOperation = "source-over"

      // 4) Draw vertical tick marks + wavelength labels at each absorption line position
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)"
      ctx.font = "bold 10.5px var(--font-geist-mono, monospace)"
      const labelColor = `rgb(${glowR}, ${glowG}, ${glowB})`

      // Group nearby lines to avoid label collisions
      const doneX = new Set<number>()
      for (const line of lines) {
        if (line.elementKey !== highlightedElement) continue
        if (line.observedWavelength < LAMBDA_MIN || line.observedWavelength > LAMBDA_MAX) continue
        const cx = Math.round(wavelengthToX(line.observedWavelength))
        if (doneX.has(cx)) continue

        // Mark a neighbourhood as done to avoid overlapping labels
        for (let dx = -14; dx <= 14; dx++) doneX.add(cx + dx)

        const label = `${line.restWavelength.toFixed(1)} nm`
        const textWidth = ctx.measureText(label).width

        // White tick
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)"
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(cx, cssHeight)
        ctx.lineTo(cx, cssHeight - 15)
        ctx.stroke()

        // Neon glow around the tick line
        ctx.strokeStyle = `rgba(${glowR}, ${glowG}, ${glowB}, 0.7)`
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(cx, cssHeight)
        ctx.lineTo(cx, cssHeight - 15)
        ctx.stroke()

        // Label background pill
        const labelX = Math.max(4, Math.min(cssWidth - textWidth - 14, cx - textWidth / 2))
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)"
        ctx.beginPath()
        ctx.roundRect(labelX - 4, 2, textWidth + 8, 16, 4)
        ctx.fill()

        // Label text
        ctx.fillStyle = labelColor
        ctx.textAlign = "left"
        ctx.fillText(label, labelX, 14)
      }

      // Draw element name badge at top-right
      const elNames: Record<ElementKey, string> = {
        H: "Hydrogen", He: "Helium", Ca: "Calcium", Na: "Sodium",
        Fe: "Iron", Mg: "Magnesium", Ti: "Titanium",
        Li: "Lithium", Ba: "Barium", Sr: "Strontium", O: "Oxygen",
        Si: "Silicon", C: "Carbon", N: "Nitrogen",
      }
      const nameLabel = `${elNames[highlightedElement]} only`
      const nameW = ctx.measureText(nameLabel).width
      ctx.fillStyle = "rgba(0, 0, 0, 0.75)"
      ctx.beginPath()
      ctx.roundRect(cssWidth - nameW - 16, 2, nameW + 12, 17, 4)
      ctx.fill()
      ctx.fillStyle = labelColor
      ctx.textAlign = "left"
      ctx.fillText(nameLabel, cssWidth - nameW - 10, 15)

    } else {
      // ============================================================
      // NORMAL MODE: draw all absorption lines on the spectrum
      // ============================================================

      // Accumulate all absorption
      const absorption = new Float32Array(cssWidth)
      for (const line of lines) {
        if (line.observedWavelength < LAMBDA_MIN - 5 || line.observedWavelength > LAMBDA_MAX + 5) continue
        const cx = wavelengthToX(line.observedWavelength)
        const sigmaPx = Math.max(0.8, (line.width / (LAMBDA_MAX - LAMBDA_MIN)) * cssWidth)
        const reach = Math.ceil(sigmaPx * 3.5)
        for (let dx = -reach; dx <= reach; dx++) {
          const x = Math.round(cx + dx)
          if (x < 0 || x >= cssWidth) continue
          const g = Math.exp(-(dx * dx) / (2 * sigmaPx * sigmaPx))
          absorption[x] = Math.min(1, absorption[x] + line.depth * g)
        }
      }

      // Draw the continuum with absorption
      for (let x = 0; x < cssWidth; x++) {
        const wl = LAMBDA_MIN + (x / cssWidth) * (LAMBDA_MAX - LAMBDA_MIN)
        const [r, g, b] = wavelengthToRGB(wl)
        const cont = Math.pow(continuum[x] / maxIntensity, 0.32)
        const brightness = (0.25 + 0.75 * cont) * (1 - absorption[x])
        ctx.fillStyle = `rgb(${Math.round(r * brightness)}, ${Math.round(g * brightness)}, ${Math.round(b * brightness)})`
        ctx.fillRect(x, 0, 1, cssHeight)
      }
    }

    // Wavelength scale
    if (showScale) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)"
      ctx.font = "10px var(--font-geist-mono, monospace)"
      ctx.textAlign = "center"
      for (let wl = 400; wl <= 700; wl += 50) {
        const x = wavelengthToX(wl)
        ctx.fillRect(x, cssHeight - 6, 1, 6)
        ctx.fillText(`${wl}`, x, cssHeight - 9)
      }
    }
  }, [lines, temperature, height, showScale, highlightedElement])

  useEffect(() => {
    draw()
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver(() => draw())
    observer.observe(container)
    return () => observer.disconnect()
  }, [draw])

  return (
    <div ref={containerRef} className="w-full">
      <canvas ref={canvasRef} className="block w-full rounded-md" aria-label="Stellar absorption spectrum" />
    </div>
  )
}