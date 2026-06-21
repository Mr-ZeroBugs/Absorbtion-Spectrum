"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import type { Composition, IonizationMode } from "@/lib/spectroscopy"

export interface SaveStarInput {
  name: string
  temperature: number
  composition: Composition
  ionization: IonizationMode
  radialVelocity: number
  rotationVelocity: number
  logG: number
  color: string
  stellarClass: string
}

export async function saveStar(input: SaveStarInput) {
  const supabase = await createClient()
  const { error } = await supabase.from("saved_stars").insert({
    name: input.name,
    temperature: input.temperature,
    composition: input.composition,
    ionization: input.ionization,
    radial_velocity: input.radialVelocity,
    rotation_velocity: input.rotationVelocity,
    log_g: input.logG,
    color: input.color,
    stellar_class: input.stellarClass,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/gallery")
  return { error: null }
}

export async function deleteStar(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from("saved_stars").delete().eq("id", id)
  if (error) return { error: error.message }
  revalidatePath("/gallery")
  return { error: null }
}
