import { StarLab } from "@/components/star-lab"
import { Toaster } from "@/components/ui/sonner"

export default function Page() {
  return (
    <main className="min-h-screen">
      <StarLab />
      <Toaster position="top-center" />
    </main>
  )
}
