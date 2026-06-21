// Stellar spectroscopy physics engine.
// Models how the 6 factors shape a star's visible absorption spectrum.
// Element catalog based on real stellar spectroscopy data.
// Elements combine all ionization states – no manual I/II switching.

export const SPEED_OF_LIGHT = 299792.458 // km/s

// Visible spectrum range used for rendering (nanometers).
export const LAMBDA_MIN = 380
export const LAMBDA_MAX = 750

export type IonizationMode = "neutral" | "singly" | "auto"

export type ElementKey =
  | "H" | "He" | "Ca" | "Na" | "Fe" | "Mg" | "Ti"
  | "Li" | "Ba" | "Sr" | "O" | "Si" | "C" | "N"

export type Composition = Record<ElementKey, number> // 0..100 relative abundance

export interface StarParams {
  temperature: number // Kelvin
  composition: Composition
  ionization: IonizationMode
  radialVelocity: number // km/s (+ = redshift / away)
  rotationVelocity: number // km/s (v sin i)
  logG: number // surface gravity, dex
}

export interface SpectralLine {
  element: string        // display label e.g. "Hydrogen"
  elementKey: ElementKey
  ion: "I" | "II" | "III" | "IV" | "mol"  // for label only
  lineName: string       // e.g. "H-alpha"
  restWavelength: number // nm
  observedWavelength: number // nm (doppler shifted)
  depth: number          // 0..1 absorption strength
  width: number          // nm (sigma of gaussian)
}

// --- Element line catalog -------------------------------------------------
// Each element entry covers ALL ionization states for that element.
// Temperature response: trapezoid – full strength at T_peak,
// linearly tapering to 0 at T_start and T_disappear.

interface LineDef {
  restWavelength: number
  ion: "I" | "II" | "III" | "IV" | "mol"
  lineName: string
  baseStrength: number
}

interface ElementDef {
  key: ElementKey
  label: string
  symbol: string
  tStart: number   // K – temperature where lines start appearing
  tPeak: number    // K – temperature where lines are strongest
  tDisappear: number // K – temperature where lines fade out
  lines: LineDef[]
}

const ELEMENT_TABLE: ElementDef[] = [
  // ===========================
  // TiO – Molecular bands, cool M stars
  // ===========================
  {
    key: "Ti",
    label: "Titanium Oxide",
    symbol: "TiO",
    tStart: 1000, tPeak: 2500, tDisappear: 4000,
    lines: [
      { restWavelength: 476.1, ion: "mol", lineName: "TiO-band 4761", baseStrength: 0.75 },
      { restWavelength: 495.4, ion: "mol", lineName: "TiO-band 4954", baseStrength: 0.75 },
      { restWavelength: 516.7, ion: "mol", lineName: "TiO-band 5167", baseStrength: 0.65 },
      { restWavelength: 544.8, ion: "mol", lineName: "TiO-band 5448", baseStrength: 0.60 },
    ],
  },

  // ===========================
  // Sodium – D lines, cool stars
  // ===========================
  {
    key: "Na",
    label: "Sodium",
    symbol: "Na",
    tStart: 1500, tPeak: 3500, tDisappear: 6500,
    lines: [
      { restWavelength: 588.995, ion: "I", lineName: "Sodium D2", baseStrength: 0.85 },
      { restWavelength: 589.592, ion: "I", lineName: "Sodium D1", baseStrength: 0.82 },
    ],
  },

  // ===========================
  // Lithium – red/cool stars
  // ===========================
  {
    key: "Li",
    label: "Lithium",
    symbol: "Li",
    tStart: 1500, tPeak: 3000, tDisappear: 5000,
    lines: [
      { restWavelength: 670.776, ion: "I", lineName: "Lithium 6708", baseStrength: 0.45 },
    ],
  },

  // ===========================
  // Calcium – neutral + ionized (H & K lines)
  // ===========================
  {
    key: "Ca",
    label: "Calcium",
    symbol: "Ca",
    tStart: 1500, tPeak: 5000, tDisappear: 10000,
    lines: [
      { restWavelength: 422.673, ion: "I", lineName: "Calcium 4227", baseStrength: 0.55 },
      { restWavelength: 393.366, ion: "II", lineName: "K-line", baseStrength: 0.95 },
      { restWavelength: 396.847, ion: "II", lineName: "H-line", baseStrength: 0.92 },
    ],
  },

  // ===========================
  // Iron – many neutral lines + Fe II
  // ===========================
  {
    key: "Fe",
    label: "Iron",
    symbol: "Fe",
    tStart: 2500, tPeak: 5500, tDisappear: 15000,
    lines: [
      { restWavelength: 438.355, ion: "I", lineName: "Iron Blue 1", baseStrength: 0.45 },
      { restWavelength: 440.475, ion: "I", lineName: "Iron Blue 2", baseStrength: 0.44 },
      { restWavelength: 441.512, ion: "I", lineName: "Iron Blue 3", baseStrength: 0.45 },
      { restWavelength: 526.954, ion: "I", lineName: "Iron Green 1", baseStrength: 0.50 },
      { restWavelength: 527.036, ion: "I", lineName: "E-line", baseStrength: 0.52 },
      { restWavelength: 516.903, ion: "II", lineName: "Iron II 5169", baseStrength: 0.40 },
    ],
  },

  // ===========================
  // Magnesium – b triplet + Mg II
  // ===========================
  {
    key: "Mg",
    label: "Magnesium",
    symbol: "Mg",
    tStart: 2500, tPeak: 6000, tDisappear: 25000,
    lines: [
      { restWavelength: 516.732, ion: "I", lineName: "Magnesium b4", baseStrength: 0.55 },
      { restWavelength: 517.268, ion: "I", lineName: "Magnesium b2", baseStrength: 0.55 },
      { restWavelength: 518.360, ion: "I", lineName: "Magnesium b1", baseStrength: 0.55 },
      { restWavelength: 448.133, ion: "II", lineName: "Magnesium 4481", baseStrength: 0.45 },
    ],
  },

  // ===========================
  // Barium – G/K stars
  // ===========================
  {
    key: "Ba",
    label: "Barium",
    symbol: "Ba",
    tStart: 2500, tPeak: 5000, tDisappear: 7500,
    lines: [
      { restWavelength: 455.403, ion: "II", lineName: "Barium 4554", baseStrength: 0.40 },
    ],
  },

  // ===========================
  // Strontium – F/G stars
  // ===========================
  {
    key: "Sr",
    label: "Strontium",
    symbol: "Sr",
    tStart: 3000, tPeak: 5000, tDisappear: 8000,
    lines: [
      { restWavelength: 407.771, ion: "II", lineName: "Strontium 4078", baseStrength: 0.40 },
    ],
  },

  // ===========================
  // Oxygen – neutral (forbidden lines)
  // ===========================
  {
    key: "O",
    label: "Oxygen",
    symbol: "O",
    tStart: 5000, tPeak: 9500, tDisappear: 15000,
    lines: [
      { restWavelength: 777.417, ion: "I", lineName: "Oxygen 7774", baseStrength: 0.35 },
    ],
  },

  // ===========================
  // Hydrogen – Balmer series (dominates A stars)
  // ===========================
  {
    key: "H",
    label: "Hydrogen",
    symbol: "H",
    tStart: 3500, tPeak: 10000, tDisappear: 25000,
    lines: [
      { restWavelength: 656.285, ion: "I", lineName: "H-alpha", baseStrength: 1.00 },
      { restWavelength: 486.133, ion: "I", lineName: "H-beta", baseStrength: 0.90 },
      { restWavelength: 434.046, ion: "I", lineName: "H-gamma", baseStrength: 0.82 },
      { restWavelength: 410.174, ion: "I", lineName: "H-delta", baseStrength: 0.78 },
      { restWavelength: 397.007, ion: "I", lineName: "H-epsilon", baseStrength: 0.72 },
    ],
  },

  // ===========================
  // Carbon – C II (molecule CH via nearby lines)
  // ===========================
  {
    key: "C",
    label: "Carbon",
    symbol: "C",
    tStart: 3500, tPeak: 15000, tDisappear: 35000,
    lines: [
      { restWavelength: 430.790, ion: "mol", lineName: "G-band (CH)", baseStrength: 0.50 },
      { restWavelength: 426.726, ion: "II", lineName: "Carbon II 4267", baseStrength: 0.45 },
    ],
  },

  // ===========================
  // Helium – neutral + ionized
  // ===========================
  {
    key: "He",
    label: "Helium",
    symbol: "He",
    tStart: 10000, tPeak: 25000, tDisappear: 80000,
    lines: [
      // Neutral He I (B stars)
      { restWavelength: 402.619, ion: "I", lineName: "Helium Blue 1", baseStrength: 0.55 },
      { restWavelength: 447.147, ion: "I", lineName: "Helium Blue 2", baseStrength: 0.72 },
      { restWavelength: 471.314, ion: "I", lineName: "Helium Blue 3", baseStrength: 0.60 },
      { restWavelength: 492.193, ion: "I", lineName: "Helium Blue 4", baseStrength: 0.55 },
      { restWavelength: 587.562, ion: "I", lineName: "D3-line", baseStrength: 0.65 },
      { restWavelength: 667.815, ion: "I", lineName: "Helium Red", baseStrength: 0.55 },
      // Ionized He II (O stars)
      { restWavelength: 420.000, ion: "II", lineName: "Helium II 4200", baseStrength: 0.55 },
      { restWavelength: 454.159, ion: "II", lineName: "Helium II 4542", baseStrength: 0.60 },
      { restWavelength: 468.571, ion: "II", lineName: "Helium II 4686", baseStrength: 0.80 },
      { restWavelength: 541.152, ion: "II", lineName: "Helium II 5411", baseStrength: 0.55 },
    ],
  },

  // ===========================
  // Silicon – multiple ionization states
  // ===========================
  {
    key: "Si",
    label: "Silicon",
    symbol: "Si",
    tStart: 9000, tPeak: 25000, tDisappear: 50000,
    lines: [
      { restWavelength: 412.807, ion: "II", lineName: "Silicon II 4128", baseStrength: 0.40 },
      { restWavelength: 413.005, ion: "II", lineName: "Silicon II 4130", baseStrength: 0.40 },
      { restWavelength: 634.711, ion: "II", lineName: "Silicon II 6347", baseStrength: 0.35 },
      { restWavelength: 455.262, ion: "III", lineName: "Silicon III", baseStrength: 0.50 },
      { restWavelength: 408.886, ion: "IV", lineName: "Silicon IV 4089", baseStrength: 0.45 },
      { restWavelength: 411.610, ion: "IV", lineName: "Silicon IV 4116", baseStrength: 0.45 },
    ],
  },

  // ===========================
  // Nitrogen – N II
  // ===========================
  {
    key: "N",
    label: "Nitrogen",
    symbol: "N",
    tStart: 18000, tPeak: 25000, tDisappear: 35000,
    lines: [
      { restWavelength: 399.500, ion: "II", lineName: "Nitrogen II", baseStrength: 0.40 },
    ],
  },
]

// Temperature response – trapezoid shape
function tempResponse(t: number, tStart: number, tPeak: number, tDisappear: number): number {
  if (t <= tStart || t >= tDisappear) return 0
  if (t <= tPeak) return (t - tStart) / (tPeak - tStart)
  return (tDisappear - t) / (tDisappear - tPeak)
}

export function computeLines(params: StarParams): SpectralLine[] {
  const { temperature, composition, ionization, radialVelocity, rotationVelocity, logG } = params
  const dopplerFactor = 1 + radialVelocity / SPEED_OF_LIGHT

  const lines: SpectralLine[] = []

  for (const def of ELEMENT_TABLE) {
    const abundance = (composition[def.key] ?? 0) / 100
    if (abundance <= 0) continue

    const tempResp = tempResponse(temperature, def.tStart, def.tPeak, def.tDisappear)
    if (tempResp <= 0.01) continue

    for (const ld of def.lines) {
      const observedWavelength = ld.restWavelength * dopplerFactor

      // Ionization bias: in "neutral" mode, suppress ionized lines;
      // in "singly" mode, suppress neutral/molecular lines.
      let ionBias = 1.0
      if (ionization === "neutral") {
        ionBias = ld.ion === "I" || ld.ion === "mol" ? 1.0 : 0.08
      } else if (ionization === "singly") {
        ionBias = ld.ion === "II" || ld.ion === "III" || ld.ion === "IV" ? 1.0 : 0.08
      }

      const strength = ld.baseStrength * abundance * tempResp * ionBias
      if (strength < 0.01) continue

      // Rotational broadening: Δλ = λ · v / c
      const rotWidth = (observedWavelength * rotationVelocity) / SPEED_OF_LIGHT * 6
      // Pressure broadening grows with surface gravity
      const pressureWidth = Math.max(0, logG - 1) * 0.28
      const width = 0.55 + rotWidth + pressureWidth

      lines.push({
        element: def.label,
        elementKey: def.key,
        ion: ld.ion,
        lineName: ld.lineName,
        restWavelength: ld.restWavelength,
        observedWavelength,
        depth: Math.min(0.96, strength),
        width,
      })
    }
  }

  return lines
}

// Blackbody (Planck) relative intensity — drives continuum color vs temperature.
export function planckIntensity(wavelengthNm: number, temperature: number) {
  const h = 6.626e-34
  const c = 2.998e8
  const kB = 1.381e-23
  const lambda = wavelengthNm * 1e-9
  const exponent = (h * c) / (lambda * kB * temperature)
  return 1 / (Math.pow(lambda, 5) * (Math.exp(exponent) - 1))
}

// Classify spectral type from temperature (Harvard classification).
export function classifyStar(temperature: number): { class: string; description: string } {
  if (temperature >= 30000) return { class: "O", description: "Blue, extremely hot and luminous" }
  if (temperature >= 10000) return { class: "B", description: "Blue-white, very hot" }
  if (temperature >= 7500) return { class: "A", description: "White, strong hydrogen lines" }
  if (temperature >= 6000) return { class: "F", description: "Yellow-white" }
  if (temperature >= 5200) return { class: "G", description: "Yellow, Sun-like" }
  if (temperature >= 3700) return { class: "K", description: "Orange, cooler" }
  return { class: "M", description: "Red, cool with molecular bands" }
}

// Approximate visible color of the star itself from temperature.
export function temperatureToHex(temperature: number): string {
  const t = Math.max(1000, Math.min(40000, temperature)) / 100
  let r: number, g: number, b: number

  if (t <= 66) {
    r = 255
    g = 99.4708025861 * Math.log(t) - 161.1195681661
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592)
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492)
  }
  if (t >= 66) {
    b = 255
  } else if (t <= 19) {
    b = 0
  } else {
    b = 138.5177312231 * Math.log(t - 10) - 305.0447927307
  }

  const clamp = (x: number) => Math.round(Math.max(0, Math.min(255, x)))
  return `#${clamp(r).toString(16).padStart(2, "0")}${clamp(g).toString(16).padStart(2, "0")}${clamp(b).toString(16).padStart(2, "0")}`
}

// Convert a visible wavelength to an approximate RGB color for the continuum.
export function wavelengthToRGB(wavelength: number): [number, number, number] {
  let r = 0, g = 0, b = 0
  if (wavelength >= 380 && wavelength < 440) {
    r = -(wavelength - 440) / (440 - 380); g = 0; b = 1
  } else if (wavelength >= 440 && wavelength < 490) {
    r = 0; g = (wavelength - 440) / (490 - 440); b = 1
  } else if (wavelength >= 490 && wavelength < 510) {
    r = 0; g = 1; b = -(wavelength - 510) / (510 - 490)
  } else if (wavelength >= 510 && wavelength < 580) {
    r = (wavelength - 510) / (580 - 510); g = 1; b = 0
  } else if (wavelength >= 580 && wavelength < 645) {
    r = 1; g = -(wavelength - 645) / (645 - 580); b = 0
  } else if (wavelength >= 645 && wavelength <= 750) {
    r = 1; g = 0; b = 0
  }

  let factor = 1
  if (wavelength >= 380 && wavelength < 420) {
    factor = 0.3 + (0.7 * (wavelength - 380)) / (420 - 380)
  } else if (wavelength >= 645 && wavelength <= 750) {
    factor = 0.3 + (0.7 * (750 - wavelength)) / (750 - 645)
  }

  return [Math.round(255 * r * factor), Math.round(255 * g * factor), Math.round(255 * b * factor)]
}

export const DEFAULT_COMPOSITION: Composition = {
  H: 20, He: 15, Ca: 8, Na: 6, Fe: 8, Mg: 8, Ti: 4,
  Li: 2, Ba: 3, Sr: 2, O: 6, Si: 6, C: 6, N: 6,
}

export const ELEMENT_META: { key: ElementKey; label: string; symbol: string }[] = [
  { key: "H", label: "Hydrogen", symbol: "H" },
  { key: "He", label: "Helium", symbol: "He" },
  { key: "Ca", label: "Calcium", symbol: "Ca" },
  { key: "Na", label: "Sodium", symbol: "Na" },
  { key: "Fe", label: "Iron", symbol: "Fe" },
  { key: "Mg", label: "Magnesium", symbol: "Mg" },
  { key: "Ti", label: "Titanium Oxide", symbol: "TiO" },
  { key: "Li", label: "Lithium", symbol: "Li" },
  { key: "Ba", label: "Barium", symbol: "Ba" },
  { key: "Sr", label: "Strontium", symbol: "Sr" },
  { key: "O", label: "Oxygen", symbol: "O" },
  { key: "Si", label: "Silicon", symbol: "Si" },
  { key: "C", label: "Carbon", symbol: "C" },
  { key: "N", label: "Nitrogen", symbol: "N" },
]