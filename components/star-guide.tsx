"use client"

import { useState } from "react"
import { createPortal } from "react-dom"
import { HelpCircle, X, FlaskConical, Star, Zap, Gauge, MoveRight, RotateCw } from "lucide-react"

// ============================================================
// Pixel space cartoon guide — Thai explanations
// Each variable gets a [?] button → centered modal
// No emoji — uses lucide icons + ASCII pixel decorations
// ============================================================

export type GuideKey =
  | "temperature"
  | "ionization"
  | "logG"
  | "radialVelocity"
  | "rotationVelocity"
  | "composition"

interface GuideEntry {
  title: string
  Icon: typeof HelpCircle
  what: string
  effect: string
  theory: string
  funFact: string
}

const GUIDES: Record<GuideKey, GuideEntry> = {
  temperature: {
    title: "อุณหภูมิพื้นผิว",
    Icon: Star,
    what: "อุณหภูมิที่พื้นผิวของดาวฤกษ์ วัดเป็นหน่วย <b>เคลวิน (K)</b> ยิ่งค่ามากแปลว่าดาวยิ่งร้อน ยิ่งน้อยแปลว่าดาวยิ่งเย็น",
    effect: "อุณหภูมิเป็นตัวกำหนด <b>สีของ continuum</b> (พื้นหลัง spectrum) — ดาวร้อนจะสว่างไปทางฟ้า/ขาว ดาวเย็นจะไปทางแดง/ส้ม รวมถึงควบคุมว่า<b>ธาตุไหนจะปรากฏเส้นดูดกลืน</b>ได้บ้าง เพราะแต่ละธาตุมีช่วงอุณหภูมิที่เหมาะสมในการดูดกลืนแสง",
    theory: "• <b>กฎการแผ่รังสีของพลังค์ (Planck's law)</b> — อธิบายสเปกตรัมของวัตถุดำ (blackbody) ที่อุณหภูมิต่างๆ<br/>• <b>การจัดประเภทสเปกตรัมฮาร์วาร์ด (Harvard Spectral Classification)</b> — O B A F G K M เรียงจากร้อนไปเย็น<br/>• <b>สมการซาฮา (Saha equation)</b> — อธิบายว่าแต่ละธาตุจะอยู่ในสถานะเป็นกลางหรือแตกตัวที่อุณหภูมิใด",
    funFact: "ดาวที่ร้อนที่สุดในเอกภพอาจมีอุณหภูมิสูงถึง 200,000 K เลยนะ! แตดาวส่วนใหญ่ที่เราเห็นอยู่ระหว่าง 2,000-40,000 K",
  },
  ionization: {
    title: "สถานะไอออไนเซชัน",
    Icon: Zap,
    what: "สถานะของอะตอมในชั้นบรรยากาศดาว — <b>Neutral (I)</b> คืออะตอมยังเป็นกลางมีอิเล็กตรอนครบ <b>Singly Ionized (II)</b> คือเสียอิเล็กตรอนไป 1 ตัว <b>Auto</b> คือให้ระบบคำนวณให้ตามอุณหภูมิ",
    effect: "ธาตุแต่ละตัวมีเส้นดูดกลืน<b>ต่างกันเมื่ออยู่ในสถานะเป็นกลาง vs แตกตัว</b> เช่น แคลเซียมเป็นกลาง (Ca I) ดูดกลืนที่ 422.7 nm แต่แคลเซียมที่แตกตัวแล้ว (Ca II) ดูดกลืนที่ 393.4 และ 396.8 nm (เส้น H & K ที่มีชื่อเสียง!) การเลือก ionization จึงเปลี่ยนตำแหน่งเส้นใน spectrum อย่างสิ้นเชิง",
    theory: "• <b>สมการไอออไนเซชันของซาฮา (Saha Ionization Equation)</b> — คำนวณสัดส่วนอะตอมที่แตกตัวที่อุณหภูมิและความดันต่างๆ<br/>• ในโหมด Auto ที่อุณหภูมิสูง (>10,000 K) ธาตุส่วนใหญ่จะแตกตัว ที่อุณหภูมิต่ำจะอยู่เป็นกลาง",
    funFact: "เส้น Calcium H & K เป็นเส้นที่นักดาราศาสตร์ใช้จำแนกดาวประเภทต่าง ๆ ได้แม่นยำมาก!",
  },
  logG: {
    title: "แรงโน้มถ่วงพื้นผิว (log g)",
    Icon: Gauge,
    what: "ค่า <b>log g</b> คือค่าลอการิทึมของความเร่งโน้มถ่วงที่พื้นผิวดาว — บอกว่าแรงโน้มถ่วงที่ผิวดาวแรงแค่ไหน ค่าต่ำ (~0-2) = ดาวยักษ์ใหญ่ (supergiant) ค่าสูง (~4-5.5) = ดาวแคระ (dwarf)",
    effect: "แรงโน้มถ่วงสูง (ดาวแคระ) ทำให้<b>ความดันในชั้นบรรยากาศสูง</b> -> อะตอมชนกันมากขึ้น -> <b>เส้น absorption กว้างขึ้น</b> (pressure broadening) ในทางกลับกัน ดาวยักษ์ที่มีแรงโน้มถ่วงต่ำจะมีเส้นที่<b>คมและแคบ</b>กว่า",
    theory: "• <b>Pressure Broadening (Stark Effect)</b> — อันตรกิริยาระหว่างอะตอมกับอนุภาคที่มีประจุทำให้ระดับพลังงานเปลี่ยน ส่งผลให้เส้นสเปกตรัมกว้างขึ้น<br/>• <b>Van der Waals Broadening</b> — แรงแวนเดอร์วาลส์ระหว่างอะตอมก็มีส่วนทำให้เส้นกว้างเช่นกัน<br/>• เป็นหนึ่งในวิธีหลักที่นักดาราศาสตร์ใช้แยกแยะระหว่างดาวยักษ์กับดาวแคระ!",
    funFact: "ดวงอาทิตย์ของเรามี log g ~ 4.44 — อยู่กึ่งกลางระหว่างดาวแคระกับดาวยักษ์พอดี",
  },
  radialVelocity: {
    title: "ความเร็วแนวรัศมี",
    Icon: MoveRight,
    what: "ความเร็วที่ดาวเคลื่อนที่<b>เข้าหาหรือออกจาก</b>โลก หน่วยเป็น km/s — ค่าบวก (+) คือเคลื่อนที่ออกจากเรา (redshift) ค่าลบ (-) คือเคลื่อนที่เข้าหาเรา (blueshift)",
    effect: "ทำให้เกิด<b>ปรากฏการณ์ดอปเปลอร์ (Doppler shift)</b> — เส้น spectrum ทั้งหมดจะ<b>เลื่อนตำแหน่ง</b>ไปทางแดงถ้าดาววิ่งออก หรือทางน้ำเงินถ้าดาววิ่งเข้า โดยความยาวคลื่นที่เปลี่ยนไปตามสัดส่วนความเร็ว",
    theory: "• <b>Doppler Effect (ปรากฏการณ์ดอปเปลอร์)</b> — คลื่นจากแหล่งที่เคลื่อนที่มีความถี่เปลี่ยนไป<br/>• สูตร: λ<sub>observed</sub> = λ<sub>rest</sub> x (1 + v/c)<br/>• ใช้ค้นพบดาวเคราะห์นอกระบบ (exoplanets) จากการวัดความเร็วแนวรัศมีของดาวแม่!",
    funFact: "เทคนิค Radial Velocity ใช้ค้นพบดาวเคราะห์นอกระบบดวงแรกที่โคจรรอบดาวฤกษ์คล้ายดวงอาทิตย์ (51 Pegasi b) ในปี 1995!",
  },
  rotationVelocity: {
    title: "ความเร็วการหมุนรอบตัวเอง (v sin i)",
    Icon: RotateCw,
    what: "ความเร็วในการหมุนรอบตัวเองของดาวฤกษ์ หน่วย km/s — ดาวหมุนเร็ว = เส้นกว้าง, ดาวหมุนช้า = เส้นแคบ",
    effect: "เนื่องจากดาวหมุนรอบตัวเอง <b>ครึ่งหนึ่งของพื้นผิวดาวเคลื่อนที่เข้าหาเรา อีกครึ่งเคลื่อนที่ออก</b> -> แต่ละครึ่งให้ Doppler shift ตรงข้ามกัน -> ผลรวมทำให้<b>เส้น absorption กว้างขึ้น</b>แบบสมมาตร (rotational broadening) ยิ่งหมุนเร็วยิ่งกว้างมาก",
    theory: "• <b>Rotational Broadening</b> — การหมุนทำให้เกิดการกระจายความเร็วแนวรัศมีทั่วพื้นผิวดาว<br/>• ความกว้างของเส้นขึ้นอยู่กับ v sin i x sin(มุมเอียง)<br/>• ใช้บอกอายุของดาวได้ — ดาวอายุน้อยมักหมุนเร็วกว่าดาวอายุมาก",
    funFact: "ดาว Spica (B1V) หมุนเร็วถึง ~199 km/s! ในขณะที่ดวงอาทิตย์หมุนแค่ ~2 km/s — ต่างกันเกือบ 100 เท่า!",
  },
  composition: {
    title: "องค์ประกอบทางเคมี",
    Icon: FlaskConical,
    what: "สัดส่วนของแต่ละธาตุในชั้นบรรยากาศของดาว — <b>H = ไฮโดรเจน, He = ฮีเลียม, Ca = แคลเซียม, Na = โซเดียม, Fe = เหล็ก, Mg = แมกนีเซียม, Ti = ไทเทเนียม</b> ค่า 0-100 แสดงความเข้มข้นสัมพัทธ์",
    effect: "ยิ่งธาตุไหนมีปริมาณมาก -> <b>เส้นดูดกลืนของธาตุนั้นยิ่งลึกและเด่นชัด</b> — นี่คือหลักการพื้นฐานของสเปกโตรสโคปี! นักดาราศาสตร์วัดความลึกของเส้นเพื่อบอกได้ว่าดาวแต่ละดวงประกอบด้วยธาตุอะไรบ้างและปริมาณเท่าไร โดยไม่ต้องไปเก็บตัวอย่างดาวเลย",
    theory: "• <b>Stellar Abundance Analysis</b> — การวิเคราะห์องค์ประกอบดาวจากสเปกตรัม<br/>• <b>Curve of Growth</b> — ความสัมพันธ์ระหว่างปริมาณธาตุกับความลึกของเส้นดูดกลืน<br/>• ดาว Population I (อายุน้อย, ธาตุหนักมาก) vs Population II (อายุมาก, ธาตุหนักน้อย)",
    funFact: "ธาตุที่หนักกว่าฮีเลียมทั้งหมดในเอกภพ (รวมถึงในร่างกายเรา!) ถูกสร้างขึ้นในแกนกลางของดาวฤกษ์และกระจายออกมาตอนดาวระเบิดเป็นซูเปอร์โนวา — เราเป็น 'stardust' จริง ๆ!",
  },
}

// Pixel-art star decorations (pure text, no emoji)
function PixelDecor() {
  return (
    <div className="pointer-events-none select-none text-[9px] leading-none tracking-[2px] text-primary/20" aria-hidden="true">
      <span className="absolute top-2 left-3">. * .</span>
      <span className="absolute top-1 right-4">* . *</span>
      <span className="absolute bottom-2 left-4">.   *</span>
      <span className="absolute bottom-1 right-3">* .</span>
    </div>
  )
}

// ============================================================
// Component
// ============================================================

interface StarGuideButtonProps {
  guideKey: GuideKey
}

export function StarGuideButton({ guideKey }: StarGuideButtonProps) {
  const [open, setOpen] = useState(false)
  const guide = GUIDES[guideKey]
  const Icon = guide.Icon

  return (
    <span className="inline-flex">
      {/* [?] Button — matches site theme */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex size-[18px] shrink-0 items-center justify-center rounded-sm border border-border bg-secondary text-[10px] font-bold text-muted-foreground hover:bg-accent hover:text-accent-foreground hover:border-primary/50 transition-colors"
        aria-label={`ข้อมูลเพิ่มเติม: ${guide.title}`}
      >
        ?
      </button>

      {/* Centered modal — portaled to body */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-background/70 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            {/* Modal panel */}
            <div
              className="relative z-10 w-full max-w-lg max-h-[85vh] overflow-y-auto
                rounded-xl border border-border bg-card p-5 shadow-2xl
                animate-in fade-in slide-in-from-top-2"
              onClick={(e) => e.stopPropagation()}
            >
              <PixelDecor />

              {/* Header */}
              <div className="flex items-start gap-3 mb-4">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                  <Icon className="size-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-heading text-sm font-semibold text-foreground">
                    {guide.title}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    คำอธิบายตัวแปรทางฟิสิกส์ดาราศาสตร์
                  </p>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  <X className="size-3" />
                </button>
              </div>

              {/* Decorator line — pixel dots */}
              <div className="flex gap-1 mb-4" aria-hidden="true">
                {[...Array(14)].map((_, i) => (
                  <span
                    key={i}
                    className="h-[3px] flex-1 rounded-full"
                    style={{
                      backgroundColor: i % 3 === 0
                        ? "var(--primary)"
                        : i % 3 === 1
                          ? "var(--border)"
                          : "var(--muted)",
                    }}
                  />
                ))}
              </div>

              {/* Sections */}
              <div className="space-y-3">
                <GuideSection
                  label="คืออะไร"
                  labelAccent="var(--primary)"
                  content={guide.what}
                />
                <GuideSection
                  label="ผลต่อ Spectrum"
                  labelAccent="var(--chart-2)"
                  content={guide.effect}
                />
                <GuideSection
                  label="ทฤษฎีที่เกี่ยวข้อง"
                  labelAccent="var(--chart-5)"
                  content={guide.theory}
                />
              </div>

              {/* Fun fact */}
              <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3 relative overflow-hidden">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded bg-primary/20 font-mono text-[10px] font-bold text-primary">
                    !
                  </span>
                  <div>
                    <span className="text-[10px] font-bold text-primary uppercase tracking-wider font-mono">
                      เกร็ดน่ารู้
                    </span>
                    <p
                      className="mt-1 text-xs leading-relaxed text-foreground/80"
                      dangerouslySetInnerHTML={{ __html: guide.funFact }}
                    />
                  </div>
                </div>
              </div>

              {/* Footer rocket decoration */}
              <div className="mt-4 flex justify-end gap-1 font-mono text-[10px] text-muted-foreground/50 select-none" aria-hidden="true">
                <span className="animate-bounce-small inline-block" style={{ animationDuration: "2s" }}>{">"}</span>
                <span className="animate-bounce-small inline-block" style={{ animationDuration: "2s", animationDelay: "0.15s" }}>{">"}</span>
                <span className="animate-bounce-small inline-block" style={{ animationDuration: "2s", animationDelay: "0.3s" }}>{">"}</span>
                <span className="ml-0.5 text-primary/50 font-bold">{"*"}</span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </span>
  )
}

function GuideSection({
  label,
  labelAccent,
  content,
}: {
  label: string
  labelAccent: string
  content: string
}) {
  return (
    <div>
      <span
        className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider font-mono"
        style={{ color: labelAccent }}
      >
        <span className="inline-block w-1 h-1 rounded-full" style={{ backgroundColor: labelAccent }} />
        {label}
      </span>
      <p
        className="mt-1 text-xs leading-relaxed text-foreground/85"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    </div>
  )
}