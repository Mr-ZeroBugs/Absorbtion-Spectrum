import type { Composition, IonizationMode } from "@/lib/spectroscopy"

export interface SavedStar {
  id: string
  name: string
  temperature: number
  composition: Composition
  ionization: IonizationMode
  radial_velocity: number
  rotation_velocity: number
  log_g: number
  color: string
  stellar_class: string
  created_at: string
}
