"use client"

import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SpectrumCanvas } from "@/components/spectrum-canvas"
import { StarGuideButton } from "@/components/star-guide"
import {
  classifyStar,
  computeLines,
  DEFAULT_COMPOSITION,
  ELEMENT_META,
  temperatureToHex,
  type Composition,
  type ElementKey,
  type IonizationMode,
} from "@/lib/spectroscopy"
import { Telescope } from "lucide-react"

const IONIZATION_LABELS: Record<IonizationMode, string> = {
  neutral: "Neutral atoms (I)",
  singly: "Singly ionized (II)",
  auto: "Auto (by temperature)",
}

export function StarLab() {
  const [temperature, setTemperature] = useState(5778)
  const [composition, setComposition] = useState<Composition>(DEFAULT_COMPOSITION)
  const [ionization, setIonization] = useState<IonizationMode>("auto")
  const [radialVelocity, setRadialVelocity] = useState(0)
  const [rotationVelocity, setRotationVelocity] = useState(2)
  const [logG, setLogG] = useState(4.4)
  const [highlightedElement, setHighlightedElement] = useState<ElementKey | null>(null)

  const totalPercent = useMemo(
    () => Object.values(composition).reduce((s, v) => s + v, 0),
    [composition],
  )

  const params = useMemo(
    () => ({ temperature, composition, ionization, radialVelocity, rotationVelocity, logG }),
    [temperature, composition, ionization, radialVelocity, rotationVelocity, logG],
  )

  const lines = useMemo(() => computeLines(params), [params])
  const classification = useMemo(() => classifyStar(temperature), [temperature])
  const starColor = useMemo(() => temperatureToHex(temperature), [temperature])

  const topLines = useMemo(() => {
    const byElement = new Map<ElementKey, { label: string; depth: number }>()
    for (const l of lines) {
      const existing = byElement.get(l.elementKey)
      if (!existing || l.depth > existing.depth) {
        byElement.set(l.elementKey, { label: l.element, depth: l.depth })
      }
    }
    return [...byElement.entries()]
      .sort((a, b) => b[1].depth - a[1].depth)
      .slice(0, 6)
  }, [lines])

  const updateElement = (key: ElementKey, value: number) => {
    setComposition((prev) => {
      const otherTotal = ELEMENT_META
        .filter((el) => el.key !== key)
        .reduce((sum, el) => sum + (prev[el.key] ?? 0), 0)
      const capped = Math.min(value, 100 - otherTotal)
      return { ...prev, [key]: Math.max(0, capped) }
    })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-10">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-primary/15 p-2.5 text-primary ring-1 ring-primary/30">
            <Telescope className="size-6" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-balance md:text-3xl">
              Stellar Spectroscopy Lab
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground text-pretty">
              Tune six physical factors and watch a star's absorption spectrum respond in real time.
            </p>
          </div>
        </div>
      </header>

      {/* Spectrum + star summary */}
      <Card className="mb-6 overflow-hidden p-0">
        <div className="grid gap-0 lg:grid-cols-[1fr_auto]">
          <div className="p-5 md:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Absorption Spectrum
              </h2>
              <span className="font-mono text-xs text-muted-foreground">380–750 nm</span>
            </div>
            <div className="rounded-lg ring-1 ring-border">
              <SpectrumCanvas
                lines={lines}
                temperature={temperature}
                height={150}
                highlightedElement={highlightedElement}
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {topLines.length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  No significant absorption lines at these settings.
                </span>
              ) : (
                topLines.map(([key, { label, depth }]) => (
                  <Badge
                    key={key}
                    variant={highlightedElement === key ? "default" : "secondary"}
                    className="font-mono text-[11px] cursor-pointer transition-colors"
                    onMouseEnter={() => setHighlightedElement(key)}
                    onMouseLeave={() => setHighlightedElement((prev) => prev === key ? null : prev)}
                  >
                    {label}
                    <span className="ml-1 opacity-70">{Math.round(depth * 100)}%</span>
                  </Badge>
                ))
              )}
            </div>
          </div>

          {/* Star disc + class */}
          <div className="flex flex-col items-center justify-center gap-3 border-t border-border bg-secondary/40 p-6 lg:w-64 lg:border-l lg:border-t-0">
            <div
              className="size-24 rounded-full"
              style={{
                background: `radial-gradient(circle at 38% 34%, #fff 0%, ${starColor} 38%, ${starColor} 60%, color-mix(in oklch, ${starColor}, black 45%) 100%)`,
                boxShadow: `0 0 50px 4px ${starColor}`,
              }}
              aria-hidden="true"
            />
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <span className="font-heading text-3xl font-bold" style={{ color: starColor }}>
                  {classification.class}
                </span>
                <Badge variant="outline" className="font-mono">
                  {temperature.toLocaleString()} K
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground text-pretty">{classification.description}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Controls grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Temperature */}
        <Card className="p-5">
          <FactorHeader index={1} title="Temperature" hint="Sets which lines appear and ionizes atoms" guideKey="temperature" />
          <ValueRow value={`${temperature.toLocaleString()} K`} />
          <Slider
            value={[temperature]}
            min={2000}
            max={45000}
            step={100}
            onValueChange={(v) => setTemperature(Array.isArray(v) ? v[0] : v)}
            className="mt-3"
          />
          <ScaleRow left="2,000 K (cool / red)" right="45,000 K (hot / blue)" />
        </Card>

        {/* Ionization */}
        <Card className="p-5">
          <FactorHeader index={3} title="Ionization State" hint="Selects neutral vs ionized line sets" guideKey="ionization" />
          <Select value={ionization} onValueChange={(v) => setIonization(v as IonizationMode)}>
            <SelectTrigger className="mt-3 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(IONIZATION_LABELS) as IonizationMode[]).map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {IONIZATION_LABELS[mode]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-3 text-xs text-muted-foreground text-pretty">
            e.g. H&nbsp;I & He&nbsp;I are neutral; He&nbsp;II & Ca&nbsp;II are ionized and appear in
            different temperature regimes.
          </p>
        </Card>

        {/* Surface gravity */}
        <Card className="p-5">
          <FactorHeader index={6} title="Surface Gravity (log g)" hint="Pressure broadening widens lines" guideKey="logG" />
          <ValueRow value={`log g = ${logG.toFixed(2)}`} />
          <Slider
            value={[logG]}
            min={0}
            max={5.5}
            step={0.1}
            onValueChange={(v) => setLogG(Array.isArray(v) ? v[0] : v)}
            className="mt-3"
          />
          <ScaleRow left="0 (supergiant, narrow)" right="5.5 (dwarf, broad)" />
        </Card>

        {/* Radial velocity */}
        <Card className="p-5">
          <FactorHeader index={4} title="Radial Velocity" hint="Doppler shifts the whole spectrum" guideKey="radialVelocity" />
          <ValueRow
            value={`${radialVelocity > 0 ? "+" : ""}${radialVelocity} km/s`}
            badge={radialVelocity === 0 ? undefined : radialVelocity > 0 ? "Redshift" : "Blueshift"}
          />
          <Slider
            value={[radialVelocity]}
            min={-600}
            max={600}
            step={5}
            onValueChange={(v) => setRadialVelocity(Array.isArray(v) ? v[0] : v)}
            className="mt-3"
          />
          <ScaleRow left="−600 (toward us)" right="+600 (away)" />
        </Card>

        {/* Rotation velocity */}
        <Card className="p-5">
          <FactorHeader index={5} title="Rotation Velocity (v sin i)" hint="Rotational broadening widens lines" guideKey="rotationVelocity" />
          <ValueRow value={`${rotationVelocity} km/s`} />
          <Slider
            value={[rotationVelocity]}
            min={0}
            max={400}
            step={2}
            onValueChange={(v) => setRotationVelocity(Array.isArray(v) ? v[0] : v)}
            className="mt-3"
          />
          <ScaleRow left="0 (sharp lines)" right="400 (very broad)" />
        </Card>
      </div>

      {/* Composition (factor 2) — full width */}
      <Card className="mt-6 p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <FactorHeader
            index={2}
            title="Chemical Composition"
            hint="Sets the depth of each element's lines — more of an element, deeper its lines"
            guideKey="composition"
          />
          <span className={cn(
            "shrink-0 font-mono text-xs font-bold px-2 py-0.5 rounded border",
            totalPercent > 100
              ? "border-red-500/50 bg-red-500/10 text-red-400"
              : totalPercent === 100
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border bg-secondary text-muted-foreground"
          )}>
            {totalPercent}%
          </span>
        </div>
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {ELEMENT_META.map((el) => (
            <div
              key={el.key}
              onMouseEnter={() => setHighlightedElement(el.key)}
              onMouseLeave={() => setHighlightedElement((prev) => prev === el.key ? null : prev)}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm">
                  <span className="inline-flex size-6 items-center justify-center rounded bg-secondary font-mono text-xs font-semibold">
                    {el.symbol}
                  </span>
                  {el.label}
                </span>
                <span className="font-mono text-xs text-muted-foreground">{composition[el.key]}%</span>
              </div>
              <Slider
                value={[composition[el.key]]}
                min={0}
                max={100}
                step={1}
                onValueChange={(v) => updateElement(el.key, Array.isArray(v) ? v[0] : v)}
              />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function FactorHeader({
  index,
  title,
  hint,
  guideKey,
}: {
  index: number
  title: string
  hint: string
  guideKey?: Parameters<typeof StarGuideButton>[0]["guideKey"]
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-xs font-bold text-primary ring-1 ring-primary/30">
        {index}
      </span>
      <div className="flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="font-heading text-sm font-semibold leading-tight">{title}</h3>
          {guideKey && <StarGuideButton guideKey={guideKey} />}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground text-pretty">{hint}</p>
      </div>
    </div>
  )
}

function ValueRow({ value, badge }: { value: string; badge?: string }) {
  return (
    <div className="mt-4 flex items-center justify-between">
      <span className="font-mono text-lg font-semibold text-foreground">{value}</span>
      {badge ? (
        <Badge variant="outline" className="text-[11px]">
          {badge}
        </Badge>
      ) : null}
    </div>
  )
}

function ScaleRow({ left, right }: { left: string; right: string }) {
  return (
    <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
      <span>{left}</span>
      <span>{right}</span>
    </div>
  )
}