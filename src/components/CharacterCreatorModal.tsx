import React, { useEffect, useRef, useState } from 'react'
import { drawBlockyHuman } from '../canvas/blockyRenderer'
import { COSMETIC_HATS, COSMETIC_OUTFITS } from '../data/dinos'
import type { CosmeticHatId, CosmeticOutfitId, GameSaveState, PlayerGender } from '../types/game'
import { soundEngine } from '../utils/sound'

interface CharacterCreatorModalProps {
  mode: 'initial' | 'wardrobe'
  save: GameSaveState
  sandboxUnlockAll: boolean
  onConfirmInitial: (gender: PlayerGender) => void
  onUpdateWardrobe: (updates: Partial<GameSaveState>) => void
  onClose?: () => void
}

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  mode,
  save,
  sandboxUnlockAll,
  onConfirmInitial,
  onUpdateWardrobe,
  onClose,
}) => {
  const [previewGender, setPreviewGender] = useState<PlayerGender>(save.playerGender)
  const [previewHat, setPreviewHat] = useState<CosmeticHatId>(save.equippedHat)
  const [previewOutfit, setPreviewOutfit] = useState<CosmeticOutfitId>(save.equippedOutfit)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    let raf = 0
    const render = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          // Pedestal platform
          ctx.fillStyle = '#d1fae5'
          ctx.beginPath()
          ctx.ellipse(canvas.width / 2, 134, 46, 14, 0, 0, Math.PI * 2)
          ctx.fill()

          const phase = performance.now() * 0.005
          drawBlockyHuman(ctx, canvas.width / 2, 106, {
            gender: previewGender,
            hatId: previewHat,
            outfitId: previewOutfit,
            walkPhase: Math.sin(phase) * 0.8,
            scale: 1.85,
            netLevel: save.netLevel,
          })
        }
      }
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [previewGender, previewHat, previewOutfit, save.netLevel])

  const handleGenderChange = (g: PlayerGender) => {
    soundEngine.playTap()
    setPreviewGender(g)
    if (mode === 'wardrobe') {
      onUpdateWardrobe({ playerGender: g })
    }
  }

  const handleHatAction = (hatId: CosmeticHatId, cost: number) => {
    soundEngine.playTap()
    setPreviewHat(hatId)
    const owned = sandboxUnlockAll || save.unlockedHats.includes(hatId)
    if (owned) {
      onUpdateWardrobe({ equippedHat: hatId })
    } else if (save.money >= cost) {
      soundEngine.playCoin()
      onUpdateWardrobe({
        money: save.money - cost,
        unlockedHats: [...save.unlockedHats, hatId],
        equippedHat: hatId,
      })
    }
  }

  const handleOutfitAction = (outfitId: CosmeticOutfitId, cost: number) => {
    soundEngine.playTap()
    setPreviewOutfit(outfitId)
    const owned = sandboxUnlockAll || save.unlockedOutfits.includes(outfitId)
    if (owned) {
      onUpdateWardrobe({ equippedOutfit: outfitId })
    } else if (save.money >= cost) {
      soundEngine.playCoin()
      onUpdateWardrobe({
        money: save.money - cost,
        unlockedOutfits: [...save.unlockedOutfits, outfitId],
        equippedOutfit: outfitId,
      })
    }
  }

  return (
    <div className="modal-backdrop" id="modal-character">
      <div className="modal-card character-modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {mode === 'initial' ? '🦕 Welcome to Dino Zoo Tycoon!' : '👕 Zookeeper Wardrobe'}
            </h2>
            <p className="modal-subtitle">
              {mode === 'initial'
                ? 'Choose your rounded-blocky zookeeper to start catching dino eggs!'
                : 'Preview any hat or outfit live before unlocking!'}
            </p>
          </div>
          {mode === 'wardrobe' && onClose && (
            <button id="btn-close-wardrobe" className="icon-close-btn" onClick={onClose}>
              ✕
            </button>
          )}
        </div>

        <div className="character-preview-row">
          <div className="character-stage">
            <canvas ref={canvasRef} width={170} height={158} className="character-canvas" />
            {mode === 'wardrobe' && <div className="wallet-pill">💵 ${save.money}</div>}
          </div>

          <div className="character-gender-col">
            <span className="section-mini-label">Zookeeper Style</span>
            <div className="gender-btn-pair">
              <button
                id="btn-choose-boy"
                type="button"
                className={`choice-pill-btn ${previewGender === 'boy' ? 'selected' : ''}`}
                onClick={() => handleGenderChange('boy')}
              >
                👦 Boy Ranger
              </button>
              <button
                id="btn-choose-girl"
                type="button"
                className={`choice-pill-btn ${previewGender === 'girl' ? 'selected' : ''}`}
                onClick={() => handleGenderChange('girl')}
              >
                👧 Girl Ranger
              </button>
            </div>

            {mode === 'initial' && (
              <p className="starter-tip">
                You start with a <strong>Starter Rope Net</strong>, <strong>1 Incubator</strong>, and{' '}
                <strong>$60</strong>. Catch speckled eggs, spin the mystery shadow wheel, and build your Dino Zoo!
              </p>
            )}
          </div>
        </div>

        {mode === 'wardrobe' && (
          <div className="wardrobe-grids">
            <div>
              <h3 className="wardrobe-heading">🎩 Hats (Tap to Preview / Buy)</h3>
              <div className="cosmetic-strip">
                {COSMETIC_HATS.map((hat) => {
                  const owned = sandboxUnlockAll || save.unlockedHats.includes(hat.id)
                  const equipped = save.equippedHat === hat.id
                  const previewing = previewHat === hat.id
                  const canAfford = save.money >= hat.cost
                  return (
                    <button
                      key={hat.id}
                      id={`btn-hat-${hat.id}`}
                      type="button"
                      className={`cosmetic-card ${equipped ? 'equipped' : ''} ${previewing ? 'previewing' : ''}`}
                      onClick={() => handleHatAction(hat.id, hat.cost)}
                    >
                      <span className="cosmetic-emoji">{hat.badge}</span>
                      <span className="cosmetic-name">{hat.name}</span>
                      <span className={`cosmetic-tag ${owned ? 'owned' : canAfford ? 'buyable' : 'locked'}`}>
                        {equipped ? 'Equipped ✓' : owned ? 'Equip' : `$${hat.cost}`}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <h3 className="wardrobe-heading">🦺 Outfits (Tap to Preview / Buy)</h3>
              <div className="cosmetic-strip">
                {COSMETIC_OUTFITS.map((outfit) => {
                  const owned = sandboxUnlockAll || save.unlockedOutfits.includes(outfit.id)
                  const equipped = save.equippedOutfit === outfit.id
                  const previewing = previewOutfit === outfit.id
                  const canAfford = save.money >= outfit.cost
                  return (
                    <button
                      key={outfit.id}
                      id={`btn-outfit-${outfit.id}`}
                      type="button"
                      className={`cosmetic-card ${equipped ? 'equipped' : ''} ${previewing ? 'previewing' : ''}`}
                      onClick={() => handleOutfitAction(outfit.id, outfit.cost)}
                    >
                      <span className="cosmetic-emoji">{outfit.badge}</span>
                      <span className="cosmetic-name">{outfit.name}</span>
                      <span className={`cosmetic-tag ${owned ? 'owned' : canAfford ? 'buyable' : 'locked'}`}>
                        {equipped ? 'Equipped ✓' : owned ? 'Equip' : `$${outfit.cost}`}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {mode === 'initial' ? (
          <button
            id="btn-confirm-character"
            type="button"
            className="primary-cta-btn"
            onClick={() => {
              soundEngine.unlock()
              soundEngine.playCatchSuccess()
              onConfirmInitial(previewGender)
            }}
          >
            🚀 Start My Dino Zoo!
          </button>
        ) : (
          <button id="btn-done-wardrobe" type="button" className="primary-cta-btn" onClick={onClose}>
            ✓ Back to Park
          </button>
        )}
      </div>
    </div>
  )
}
