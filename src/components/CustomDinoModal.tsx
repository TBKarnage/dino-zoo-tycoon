import React, { useEffect, useRef, useState } from 'react'
import { drawBlockyDino } from '../canvas/blockyRenderer'
import {
  CUSTOM_DINO_COLORS,
  CUSTOM_DINO_FACTS,
  CUSTOM_DINO_FEATURES,
  CUSTOM_DINO_FRAMES,
  CUSTOM_DINO_NAME_PREFIXES,
  CUSTOM_DINO_NAME_SUFFIXES,
  CUSTOM_PAYMENT_PRESETS,
} from '../data/dinos'
import type { CustomDinoConfig, DinoDiet, DinoFrame, DinoSpecialFeature } from '../types/game'
import { soundEngine } from '../utils/sound'

interface CustomDinoModalProps {
  onCreateCustomDino: (config: CustomDinoConfig) => void
  onClose: () => void
}

export const CustomDinoModal: React.FC<CustomDinoModalProps> = ({
  onCreateCustomDino,
  onClose,
}) => {
  const [prefix, setPrefix] = useState(CUSTOM_DINO_NAME_PREFIXES[0])
  const [suffix, setSuffix] = useState(CUSTOM_DINO_NAME_SUFFIXES[0])
  const [diet, setDiet] = useState<DinoDiet>('herbivore')
  const [frame, setFrame] = useState<DinoFrame>('trex')
  const [feature, setFeature] = useState<DinoSpecialFeature>('crown_spikes')
  const [primaryColor, setPrimaryColor] = useState(CUSTOM_DINO_COLORS[0])
  const [secondaryColor, setSecondaryColor] = useState(CUSTOM_DINO_COLORS[2])
  const [paymentPresetId, setPaymentPresetId] = useState(CUSTOM_PAYMENT_PRESETS[1].id)
  const [factIndex, setFactIndex] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    let raf = 0
    const render = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = '#e0f2fe'
          ctx.beginPath()
          ctx.ellipse(canvas.width / 2, 134, 58, 16, 0, 0, Math.PI * 2)
          ctx.fill()

          const t = performance.now() * 0.004
          drawBlockyDino(ctx, canvas.width / 2, 108, {
            frame,
            primaryColor,
            secondaryColor,
            bellyColor: '#fef9c3',
            specialFeature: feature,
            scale: 1.65,
            walkPhase: t * 2,
          })
        }
      }
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [frame, primaryColor, secondaryColor, feature])

  const selectedPayment =
    CUSTOM_PAYMENT_PRESETS.find((p) => p.id === paymentPresetId) ?? CUSTOM_PAYMENT_PRESETS[1]

  const handleCreate = () => {
    soundEngine.playCatchSuccess()
    const config: CustomDinoConfig = {
      id: `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: `${prefix}-${suffix}`,
      diet,
      frame,
      specialFeature: feature,
      primaryColor,
      secondaryColor,
      bellyColor: '#fef9c3',
      paymentPresetId: selectedPayment.id,
      ticketValue: selectedPayment.ticketValue,
      fact: CUSTOM_DINO_FACTS[factIndex % CUSTOM_DINO_FACTS.length],
    }
    onCreateCustomDino(config)
  }

  return (
    <div className="modal-backdrop" id="modal-custom-dino">
      <div className="modal-card custom-dino-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🧬 Custom Dino Creator Lab</h2>
            <p className="modal-subtitle">
              Master Zookeeper Reward! Build a custom blocky dino & pick its preset visitor ticket price!
            </p>
          </div>
          <button id="btn-close-custom-lab" type="button" className="icon-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="custom-dino-layout">
          <div className="custom-preview-box">
            <canvas ref={canvasRef} width={190} height={156} />
            <div className="custom-name-badge">
              {prefix}-{suffix}
            </div>
            <div className="custom-sub-badge">
              {diet === 'herbivore' ? '🌿 Vegetarian' : '🥩 Carnivore'} • {selectedPayment.badge}
            </div>
          </div>

          <div className="custom-controls-scroll">
            <div className="control-group">
              <label className="section-mini-label">Preset Name Combo</label>
              <div className="chip-wrap">
                {CUSTOM_DINO_NAME_PREFIXES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`mini-chip ${prefix === p ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playTap()
                      setPrefix(p)
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="chip-wrap" style={{ marginTop: 6 }}>
                {CUSTOM_DINO_NAME_SUFFIXES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`mini-chip ${suffix === s ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playTap()
                      setSuffix(s)
                    }}
                  >
                    -{s}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <label className="section-mini-label">Body Shape & Diet Preset</label>
              <div className="chip-wrap">
                {CUSTOM_DINO_FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`mini-chip ${frame === f.id ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playTap()
                      setFrame(f.id)
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="chip-wrap" style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className={`mini-chip ${diet === 'herbivore' ? 'active' : ''}`}
                  onClick={() => setDiet('herbivore')}
                >
                  🌿 Vegetarian (Eats Veggies)
                </button>
                <button
                  type="button"
                  className={`mini-chip ${diet === 'carnivore' ? 'active' : ''}`}
                  onClick={() => setDiet('carnivore')}
                >
                  🥩 Carnivore (Eats Meat)
                </button>
              </div>
            </div>

            <div className="control-group">
              <label className="section-mini-label">Special Feature & Colors</label>
              <div className="chip-wrap">
                {CUSTOM_DINO_FEATURES.map((feat) => (
                  <button
                    key={feat.id}
                    type="button"
                    className={`mini-chip ${feature === feat.id ? 'active' : ''}`}
                    onClick={() => setFeature(feat.id)}
                  >
                    {feat.label}
                  </button>
                ))}
              </div>
              <div className="swatch-row">
                {CUSTOM_DINO_COLORS.map((c) => (
                  <button
                    key={`p_${c}`}
                    type="button"
                    className={`color-dot ${primaryColor === c ? 'selected' : ''}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setPrimaryColor(c)}
                    aria-label={`Primary color ${c}`}
                  />
                ))}
                <span className="swatch-divider">|</span>
                {CUSTOM_DINO_COLORS.map((c) => (
                  <button
                    key={`s_${c}`}
                    type="button"
                    className={`color-dot ${secondaryColor === c ? 'selected' : ''}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setSecondaryColor(c)}
                    aria-label={`Accent color ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="control-group">
              <label className="section-mini-label">🎟️ Visitor Payment Preset (Preset Options Only)</label>
              <div className="payment-preset-grid">
                {CUSTOM_PAYMENT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    id={`btn-payment-preset-${preset.id}`}
                    type="button"
                    className={`payment-preset-btn ${paymentPresetId === preset.id ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playTap()
                      setPaymentPresetId(preset.id)
                      setFactIndex((i) => i + 1)
                    }}
                  >
                    <strong>{preset.badge}</strong>
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <button id="btn-create-custom-dino" type="button" className="primary-cta-btn" onClick={handleCreate}>
          ✨ Hatch Custom Dino into Exhibit Pit!
        </button>
      </div>
    </div>
  )
}
