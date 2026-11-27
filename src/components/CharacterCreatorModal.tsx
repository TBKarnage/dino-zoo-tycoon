import React, { useEffect, useRef, useState } from 'react'
import { drawBlockyHuman } from '../canvas/blockyRenderer'
import {
  COSMETIC_ACCESSORIES,
  COSMETIC_HATS,
  COSMETIC_OUTFITS,
  HAIR_COLORS,
  SKIN_TONES,
} from '../data/dinos'
import type {
  CosmeticAccessoryId,
  CosmeticHatId,
  CosmeticOutfitId,
  GameSaveState,
  PlayerGender,
} from '../types/game'
import { soundEngine } from '../utils/sound'

interface CharacterCreatorModalProps {
  mode: 'initial' | 'wardrobe'
  save: GameSaveState
  sandboxUnlockAll: boolean
  onConfirmInitial: (gender: PlayerGender, skinTone: string, hairColor: string) => void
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
  const [previewSkin, setPreviewSkin] = useState<string>(save.skinTone)
  const [previewHair, setPreviewHair] = useState<string>(save.hairColor)
  const [previewHat, setPreviewHat] = useState<CosmeticHatId>(save.equippedHat)
  const [previewOutfit, setPreviewOutfit] = useState<CosmeticOutfitId>(save.equippedOutfit)
  const [previewAcc, setPreviewAcc] = useState<CosmeticAccessoryId>(save.equippedAccessory)
  const [wardrobeTab, setWardrobeTab] = useState<'outfits' | 'hats' | 'packs'>('outfits')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    let raf = 0
    const render = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = '#d1fae5'
          ctx.beginPath()
          ctx.ellipse(canvas.width / 2, 134, 48, 14, 0, 0, Math.PI * 2)
          ctx.fill()

          const phase = performance.now() * 0.005
          drawBlockyHuman(ctx, canvas.width / 2, 106, {
            gender: previewGender,
            skinTone: previewSkin,
            hairColor: previewHair,
            hatId: previewHat,
            outfitId: previewOutfit,
            accessoryId: previewAcc,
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
  }, [previewGender, previewSkin, previewHair, previewHat, previewOutfit, previewAcc, save.netLevel])

  const handleGenderChange = (g: PlayerGender) => {
    soundEngine.playTap()
    setPreviewGender(g)
    if (mode === 'wardrobe') {
      onUpdateWardrobe({ playerGender: g })
    }
  }

  const handleSkinChange = (tone: string) => {
    soundEngine.playTap()
    setPreviewSkin(tone)
    if (mode === 'wardrobe') {
      onUpdateWardrobe({ skinTone: tone })
    }
  }

  const handleHairChange = (color: string) => {
    soundEngine.playTap()
    setPreviewHair(color)
    if (mode === 'wardrobe') {
      onUpdateWardrobe({ hairColor: color })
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

  const handleAccessoryAction = (accId: CosmeticAccessoryId, cost: number) => {
    soundEngine.playTap()
    setPreviewAcc(accId)
    const owned = sandboxUnlockAll || save.unlockedAccessories.includes(accId)
    if (owned) {
      onUpdateWardrobe({ equippedAccessory: accId })
    } else if (save.money >= cost) {
      soundEngine.playCoin()
      onUpdateWardrobe({
        money: save.money - cost,
        unlockedAccessories: [...save.unlockedAccessories, accId],
        equippedAccessory: accId,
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
                ? 'Customize your rounded-blocky zookeeper before entering your Dino Zoo!'
                : 'Customize skin, hair, 10 outfits, 10 hats & 6 backpacks with live preview!'}
            </p>
          </div>
          {mode === 'wardrobe' && onClose && (
            <button id="btn-close-wardrobe" type="button" className="icon-close-btn" onClick={onClose}>
              ✕
            </button>
          )}
        </div>

        <div className="character-preview-row">
          <div className="character-stage">
            <canvas ref={canvasRef} width={170} height={154} className="character-canvas" />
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

            <div className="swatch-labeled-row">
              <span className="section-mini-label">Skin</span>
              <div className="swatch-row">
                {SKIN_TONES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    className={`color-dot ${previewSkin === tone ? 'selected' : ''}`}
                    style={{ backgroundColor: tone }}
                    onClick={() => handleSkinChange(tone)}
                    aria-label={`Skin tone ${tone}`}
                  />
                ))}
              </div>
            </div>

            <div className="swatch-labeled-row">
              <span className="section-mini-label">Hair</span>
              <div className="swatch-row">
                {HAIR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`color-dot ${previewHair === color ? 'selected' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => handleHairChange(color)}
                    aria-label={`Hair color ${color}`}
                  />
                ))}
              </div>
            </div>

            {mode === 'initial' && (
              <p className="starter-tip">
                Explore <strong>Herbivore Valley</strong> &amp; <strong>Carnivore Canyon</strong>, hatch eggs inside your{' '}
                <strong>Hatchery Lab</strong>, and keep hungry dinos well fed!
              </p>
            )}
          </div>
        </div>

        {mode === 'wardrobe' && (
          <>
            <div className="tab-bar">
              <button
                id="tab-wardrobe-outfits"
                type="button"
                className={`tab-btn ${wardrobeTab === 'outfits' ? 'active' : ''}`}
                onClick={() => setWardrobeTab('outfits')}
              >
                🦺 Outfits ({COSMETIC_OUTFITS.length})
              </button>
              <button
                id="tab-wardrobe-hats"
                type="button"
                className={`tab-btn ${wardrobeTab === 'hats' ? 'active' : ''}`}
                onClick={() => setWardrobeTab('hats')}
              >
                🎩 Hats ({COSMETIC_HATS.length})
              </button>
              <button
                id="tab-wardrobe-packs"
                type="button"
                className={`tab-btn ${wardrobeTab === 'packs' ? 'active' : ''}`}
                onClick={() => setWardrobeTab('packs')}
              >
                🎒 Packs &amp; Capes ({COSMETIC_ACCESSORIES.length})
              </button>
            </div>

            <div className="wardrobe-grids">
              {wardrobeTab === 'outfits' && (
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
              )}

              {wardrobeTab === 'hats' && (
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
              )}

              {wardrobeTab === 'packs' && (
                <div className="cosmetic-strip">
                  {COSMETIC_ACCESSORIES.map((acc) => {
                    const owned = sandboxUnlockAll || save.unlockedAccessories.includes(acc.id)
                    const equipped = save.equippedAccessory === acc.id
                    const previewing = previewAcc === acc.id
                    const canAfford = save.money >= acc.cost
                    return (
                      <button
                        key={acc.id}
                        id={`btn-acc-${acc.id}`}
                        type="button"
                        className={`cosmetic-card ${equipped ? 'equipped' : ''} ${previewing ? 'previewing' : ''}`}
                        onClick={() => handleAccessoryAction(acc.id, acc.cost)}
                      >
                        <span className="cosmetic-emoji">{acc.badge}</span>
                        <span className="cosmetic-name">{acc.name}</span>
                        <span className={`cosmetic-tag ${owned ? 'owned' : canAfford ? 'buyable' : 'locked'}`}>
                          {equipped ? 'Equipped ✓' : owned ? 'Equip' : `$${acc.cost}`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {mode === 'initial' ? (
          <button
            id="btn-confirm-character"
            type="button"
            className="primary-cta-btn"
            onClick={() => {
              soundEngine.unlock()
              soundEngine.playCatchSuccess()
              onConfirmInitial(previewGender, previewSkin, previewHair)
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
