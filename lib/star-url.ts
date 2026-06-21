import type { Composition, IonizationMode } from "@/lib/spectroscopy"
import type { SavedStar } from "@/lib/types"

export interface StarState {
  temperature: number
  composition: Composition
  ionization: IonizationMode
  radialVelocity: number
  rotationVelocity: number
  logG: number
  name?: string
}

// Encode a star's parameters into a compact URL-safe token.
export function encodeStarState(state: StarState): string {
  const json = JSON.stringify(state)
  if (typeof window === "undefined") {
    return Buffer.from(json).toString("base64url")
  }
  return btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

export function decodeStarState(token: string): StarState | null {
  try {
    const normalized = token.replace(/-/g, "+").replace(/_/g, "/")
    const json =
      typeof window === "undefined"
        ? Buffer.from(token, "base64url").toString("utf8")
        : decodeURIComponent(escape(atob(normalized)))
    return JSON.parse(json) as StarState
  } catch {
    return null
  }
}

export function savedStarToState(star: SavedStar): StarState {
  return {
    temperature: star.temperature,
    composition: star.composition,
    ionization: star.ionization,
    radialVelocity: star.radial_velocity,
    rotationVelocity: star.rotation_velocity,
    logG: star.log_g,
    name: star.name,
  }
}
