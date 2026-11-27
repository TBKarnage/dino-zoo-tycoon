import React, { useEffect, useMemo, useRef, useState } from 'react'
import { drawBlockyDino, drawSpeckledEgg, getRenderOptionsForDino } from '../canvas/blockyRenderer'
import { DINO_BY_ID, DINO_SPECIES, RARITY_META } from '../data/dinos'
import type { DinoSpecies, SpeckledEgg } from '../types/game'
import { soundEngine } from '../utils/sound'

interface HatchWheelModalProps {
  egg: SpeckledEgg
  onCompleteHatch: (species: DinoSpecies) => void
}

const SLICE_COLORS = [
  '#fef08a',
  '#bae6fd',
  '#bbf7d0',
  '#fed7aa',
  '#e9d5ff',
  '#fecdd3',
  '#99f6e4',
  '#fde68a',
]

export const HatchWheelModal: React.FC<HatchWheelModalProps> = ({ egg, onCompleteHatch }) => {
  const targetSpecies = DINO_BY_ID[egg.hiddenSpeciesId] ?? DINO_SPECIES[0]

  // Build an 8-wedge Price-is-Right style wheel with dinosaur SHADOWS ONLY!
  // Target species is always placed at wedge index 0, and we spin to land squarely on wedge 0!
  const wheelSpecies = useMemo(() => {
    const others = DINO_SPECIES.filter((s) => s.id !== targetSpecies.id)
    // Deterministic shuffle seeded by egg id characters
    let seed = 7
    for (let i = 0; i < egg.id.length; i++) {
      seed = (seed * 31 + egg.id.charCodeAt(i)) % 9973
    }
    const picked: DinoSpecies[] = [targetSpecies]
    const pool = [...others]
    while (picked.length < 8 && pool.length > 0) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      const idx = seed % pool.length
      picked.push(pool.splice(idx, 1)[0])
    }
    return picked
  }, [egg.id, targetSpecies])

  const [phase, setPhase] = useState<'ready' | 'spinning' | 'revealed'>('ready')
  const [visibleStars, setVisibleStars] = useState<number>(0)

  const wheelCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const revealCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const angleRef = useRef<number>(0.42)
  const flapperKickRef = useRef<number>(0)

  // Draw the spinning wheel with dinosaur SHADOWS ONLY
  useEffect(() => {
    if (phase === 'revealed') return
    let raf = 0
    const sliceArc = (Math.PI * 2) / wheelSpecies.length

    const renderWheel = () => {
      const canvas = wheelCanvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const w = canvas.width
          const h = canvas.height
          ctx.clearRect(0, 0, w, h)

          const cx = w * 0.56
          const cy = h * 0.52
          const radius = Math.min(w, h) * 0.41

          // Small wobbling speckled egg in bottom-left corner
          const wobble = Math.sin(performance.now() * 0.01) * (phase === 'spinning' ? 0.16 : 0.06)
          drawSpeckledEgg(ctx, 56, h - 58, 28, 36, egg.specks, { wobbleRad: wobble })

          // Outer golden carnival bezel
          ctx.save()
          ctx.beginPath()
          ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2)
          ctx.fillStyle = '#b45309'
          ctx.fill()
          ctx.beginPath()
          ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2)
          ctx.fillStyle = '#fbbf24'
          ctx.fill()

          // Rotating wheel slices
          ctx.save()
          ctx.translate(cx, cy)
          ctx.rotate(angleRef.current)

          for (let i = 0; i < wheelSpecies.length; i++) {
            const start = i * sliceArc - sliceArc / 2
            const end = start + sliceArc

            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.arc(0, 0, radius, start, end)
            ctx.closePath()
            ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length]
            ctx.fill()
            ctx.strokeStyle = '#78350f'
            ctx.lineWidth = 2.5
            ctx.stroke()

            // Draw ONLY the dark mystery dinosaur SHADOW inside each slice!
            const mid = start + sliceArc / 2
            ctx.save()
            ctx.rotate(mid)
            ctx.translate(radius * 0.64, 0)
            ctx.rotate(Math.PI / 2)
            const sp = wheelSpecies[i]
            drawBlockyDino(ctx, 0, 6, {
              frame: sp.frame,
              primaryColor: '#0f172a',
              secondaryColor: '#0f172a',
              bellyColor: '#0f172a',
              scale: 0.62,
              shadowOnly: true,
            })
            ctx.restore()

            // Rim peg (Price-is-Right style)
            const pegX = Math.cos(start) * (radius - 3)
            const pegY = Math.sin(start) * (radius - 3)
            ctx.beginPath()
            ctx.arc(pegX, pegY, 4.5, 0, Math.PI * 2)
            ctx.fillStyle = '#ffffff'
            ctx.fill()
            ctx.strokeStyle = '#451a03'
            ctx.lineWidth = 1.8
            ctx.stroke()
          }

          // Center hub cap
          ctx.beginPath()
          ctx.arc(0, 0, 22, 0, Math.PI * 2)
          ctx.fillStyle = '#ef4444'
          ctx.fill()
          ctx.strokeStyle = '#fef08a'
          ctx.lineWidth = 4
          ctx.stroke()

          ctx.fillStyle = '#ffffff'
          ctx.font = '900 15px system-ui, sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText('?', 0, 1)

          ctx.restore()

          // Top pointer flapper (at angle -PI/2, pointing straight down at winning wedge!)
          flapperKickRef.current *= 0.86
          ctx.save()
          ctx.translate(cx, cy - radius - 12)
          ctx.rotate(-flapperKickRef.current * 0.55)
          ctx.beginPath()
          ctx.moveTo(-12, -8)
          ctx.lineTo(12, -8)
          ctx.lineTo(0, 22)
          ctx.closePath()
          ctx.fillStyle = '#ef4444'
          ctx.fill()
          ctx.strokeStyle = '#7f1d1d'
          ctx.lineWidth = 2.5
          ctx.stroke()
          ctx.restore()

          ctx.restore()
        }
      }
      raf = requestAnimationFrame(renderWheel)
    }

    raf = requestAnimationFrame(renderWheel)
    return () => cancelAnimationFrame(raf)
  }, [egg.specks, phase, wheelSpecies])

  // Draw the hatched full-color dinosaur in 'revealed' phase!
  useEffect(() => {
    if (phase !== 'revealed') return
    let raf = 0
    const renderReveal = () => {
      const canvas = revealCanvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const w = canvas.width
          const h = canvas.height
          ctx.clearRect(0, 0, w, h)

          const t = performance.now() * 0.004
          // Radiant burst rays
          ctx.save()
          ctx.translate(w / 2, h / 2 + 6)
          ctx.rotate(t * 0.25)
          const rarityColor = RARITY_META[targetSpecies.rarity].color
          for (let i = 0; i < 12; i++) {
            ctx.rotate((Math.PI * 2) / 12)
            ctx.fillStyle = i % 2 === 0 ? `${rarityColor}28` : 'rgba(253, 224, 71, 0.2)'
            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.lineTo(-14, -110)
            ctx.lineTo(14, -110)
            ctx.closePath()
            ctx.fill()
          }
          ctx.restore()

          const opts = getRenderOptionsForDino(targetSpecies.id)
          drawBlockyDino(ctx, w / 2, h / 2 + 18, {
            ...opts,
            scale: (opts.scale ?? 1) * 1.9,
            walkPhase: t * 2,
            happyBounce: Math.abs(Math.sin(t * 1.8)) * 10,
          })
        }
      }
      raf = requestAnimationFrame(renderReveal)
    }
    raf = requestAnimationFrame(renderReveal)
    return () => cancelAnimationFrame(raf)
  }, [phase, targetSpecies.id, targetSpecies.rarity])

  const startSpin = () => {
    if (phase !== 'ready') return
    soundEngine.unlock()
    setPhase('spinning')

    // Wedge 0 center is at rotation angle 0. Pointer is at top (-PI/2).
    // So wedge 0 aligns with top pointer when angleRef === -PI/2 (mod 2*PI).
    const sliceArc = (Math.PI * 2) / wheelSpecies.length
    const jitter = (Math.random() - 0.5) * sliceArc * 0.36
    const fullSpins = 5 * Math.PI * 2
    const startAngle = angleRef.current
    const targetAngle = fullSpins - Math.PI / 2 + jitter
    const durationMs = 3400
    const startMs = performance.now()
    let lastPegIndex = Math.floor((startAngle + Math.PI / 2) / sliceArc)

    const animateSpin = (now: number) => {
      const elapsed = now - startMs
      const p = Math.min(1, elapsed / durationMs)
      // Smooth cubic-quartic ease out like a heavy game-show wheel
      const eased = 1 - Math.pow(1 - p, 3.6)
      const current = startAngle + (targetAngle - startAngle) * eased
      angleRef.current = current

      const pegIndex = Math.floor((current + Math.PI / 2 + sliceArc / 2) / sliceArc)
      if (pegIndex !== lastPegIndex) {
        lastPegIndex = pegIndex
        flapperKickRef.current = 1
        soundEngine.playWheelTick(1 - p)
      }

      if (p < 1) {
        requestAnimationFrame(animateSpin)
      } else {
        setTimeout(() => {
          setPhase('revealed')
          soundEngine.playHatchReveal(targetSpecies.stars)
          setVisibleStars(0)
          for (let s = 1; s <= targetSpecies.stars; s++) {
            setTimeout(() => {
              setVisibleStars(s)
              soundEngine.playStarPop(s)
            }, s * 190)
          }
        }, 420)
      }
    }

    requestAnimationFrame(animateSpin)
  }

  const rarityInfo = RARITY_META[targetSpecies.rarity]

  return (
    <div className="modal-backdrop hatch-backdrop" id="modal-hatch-wheel">
      <div className="modal-card hatch-modal-card">
        {phase !== 'revealed' ? (
          <>
            <div className="hatch-badge-top">🥚 MYSTERY DINO HATCHING CUTSCENE</div>
            <h2 className="modal-title center">Spin the Dino Shadow Wheel!</h2>
            <p className="modal-subtitle center">
              Only dinosaur shadows appear on the wheel—spin to see who is hatching!
            </p>

            <div className="wheel-canvas-wrap">
              <canvas ref={wheelCanvasRef} width={340} height={270} className="wheel-canvas" />
            </div>

            <button
              id="btn-spin-wheel"
              type="button"
              className="primary-cta-btn gold-cta-btn"
              disabled={phase === 'spinning'}
              onClick={startSpin}
            >
              {phase === 'spinning' ? '🎡 Spinning... Tick-Tick-Tick!' : '🎡 SPIN THE WHEEL!'}
            </button>
          </>
        ) : (
          <div className="hatch-reveal-panel">
            <div
              className="rarity-pill-banner"
              style={{ backgroundColor: rarityInfo.bg, borderColor: rarityInfo.color, color: rarityInfo.color }}
            >
              {rarityInfo.label.toUpperCase()} DINO HATCHED!
            </div>

            <h2 className="hatched-dino-title" id="hatched-dino-name">
              {targetSpecies.name}
            </h2>

            <div className="star-rating-row" id="hatched-star-rating" aria-label={`${targetSpecies.stars} Star ${rarityInfo.label}`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`hatch-star ${n <= visibleStars ? 'lit' : 'dim'}`}
                >
                  ★
                </span>
              ))}
            </div>

            <canvas ref={revealCanvasRef} width={280} height={190} className="reveal-canvas" />

            <div className="hatched-meta-tags">
              <span className="meta-chip">
                {targetSpecies.diet === 'herbivore' ? '🌿 Vegetarian (Herbivore)' : '🥩 Meat-Eater (Carnivore)'}
              </span>
              <span className="meta-chip">🎟️ ${targetSpecies.baseTicketValue} / visitor</span>
            </div>

            <p className="hatched-fact">“{targetSpecies.fact}”</p>

            <button
              id="btn-send-to-pen"
              type="button"
              className="primary-cta-btn"
              onClick={() => {
                soundEngine.playTap()
                onCompleteHatch(targetSpecies)
              }}
            >
              🦕 Send to Exhibit Pen!
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
