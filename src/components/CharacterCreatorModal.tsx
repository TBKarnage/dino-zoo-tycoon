import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  drawBlockyDino,
  drawBlockyHuman,
  getRenderOptionsForDino,
} from '../canvas/blockyRenderer'
import { drawCustomPlayer } from '../canvas/playerRenderer'
import {
  COSMETIC_ACCESSORIES,
  COSMETIC_HATS,
  COSMETIC_OUTFITS,
  DINO_OUTFITS,
  DINO_SPECIES,
  HAIR_COLORS,
  SKIN_TONES,
} from '../data/dinos'
import type {
  CosmeticAccessoryId,
  CosmeticHatId,
  CosmeticOutfitId,
  CustomDinoConfig,
  DinoOutfitId,
  GameSaveState,
  PlayerGender,
} from '../types/game'
import { soundEngine } from '../utils/sound'

interface CosmeticThumbCanvasProps {
  kind: 'outfit' | 'hat' | 'pack'
  gender: PlayerGender
  skinTone: string
  hairColor: string
  hatId: CosmeticHatId
  outfitId: CosmeticOutfitId
  accessoryId: CosmeticAccessoryId
}

const CosmeticThumbCanvas: React.FC<CosmeticThumbCanvasProps> = ({
  kind,
  gender,
  skinTone,
  hairColor,
  hatId,
  outfitId,
  accessoryId,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (kind === 'hat') {
      drawCustomPlayer(ctx, 44, 92, {
        gender,
        skinTone,
        hairColor,
        hatId,
        outfitId,
        accessoryId: 'none',
        scale: 1.55,
      })
    } else if (kind === 'pack') {
      drawCustomPlayer(ctx, 52, 62, {
        gender,
        skinTone,
        hairColor,
        hatId,
        outfitId,
        accessoryId,
        scale: 1.25,
      })
    } else {
      drawCustomPlayer(ctx, 44, 58, {
        gender,
        skinTone,
        hairColor,
        hatId,
        outfitId,
        accessoryId: 'none',
        scale: 1.15,
      })
    }
  }, [kind, gender, skinTone, hairColor, hatId, outfitId, accessoryId])

  return (
    <canvas
      ref={ref}
      width={88}
      height={88}
      className="cosmetic-thumb-canvas"
      style={{ width: 44, height: 44 }}
    />
  )
}

interface CharacterCreatorModalProps {
  mode: 'initial' | 'wardrobe'
  initialTab?: 'outfits' | 'hats' | 'packs' | 'dino_outfits'
  initialDinoSpeciesId?: string
  save: GameSaveState
  sandboxUnlockAll: boolean
  onConfirmInitial: (gender: PlayerGender, skinTone: string, hairColor: string) => void
  onUpdateWardrobe: (updates: Partial<GameSaveState>) => void
  onClose?: () => void
}

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  mode,
  initialTab = 'outfits',
  initialDinoSpeciesId,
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
  const [wardrobeTab, setWardrobeTab] = useState<'outfits' | 'hats' | 'packs' | 'dino_outfits'>(
    initialTab,
  )

  const defaultDinoKey =
    initialDinoSpeciesId ??
    save.customDinos[0]?.id ??
    save.unlockedSpeciesIds[0] ??
    DINO_SPECIES[4].id
  const [selectedDinoKey, setSelectedDinoKey] = useState<string>(defaultDinoKey)
  const [previewDinoOutfit, setPreviewDinoOutfit] = useState<DinoOutfitId>(
    save.dinoOutfitsBySpecies[defaultDinoKey] ?? 'none',
  )

  const selectedCustomConfig: CustomDinoConfig | undefined = useMemo(
    () => save.customDinos.find((c) => c.id === selectedDinoKey),
    [save.customDinos, selectedDinoKey],
  )

  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    let raf = 0
    const render = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = wardrobeTab === 'dino_outfits' ? '#fef3c7' : '#d1fae5'
          ctx.beginPath()
          ctx.ellipse(canvas.width / 2, 134, 52, 14, 0, 0, Math.PI * 2)
          ctx.fill()

          const phase = performance.now() * 0.005
          if (wardrobeTab === 'dino_outfits' && mode === 'wardrobe') {
            const opts = getRenderOptionsForDino(
              selectedCustomConfig ? 'parasaurolophus' : selectedDinoKey,
              selectedCustomConfig,
              previewDinoOutfit,
            )
            drawBlockyDino(ctx, canvas.width / 2, 108, {
              ...opts,
              scale: (opts.scale ?? 1) * 1.55,
              walkPhase: phase * 1.6,
              happyBounce: Math.abs(Math.sin(phase * 1.3)) * 5,
            })
          } else {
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
      }
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [
    mode,
    wardrobeTab,
    selectedDinoKey,
    selectedCustomConfig,
    previewDinoOutfit,
    previewGender,
    previewSkin,
    previewHair,
    previewHat,
    previewOutfit,
    previewAcc,
    save.netLevel,
  ])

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

  const handleDinoOutfitAction = (outfitId: DinoOutfitId, cost: number) => {
    soundEngine.playTap()
    setPreviewDinoOutfit(outfitId)
    const owned = sandboxUnlockAll || save.unlockedDinoOutfits.includes(outfitId)
    if (owned) {
      onUpdateWardrobe({
        dinoOutfitsBySpecies: {
          ...save.dinoOutfitsBySpecies,
          [selectedDinoKey]: outfitId,
        },
      })
    } else if (save.money >= cost) {
      soundEngine.playCoin()
      onUpdateWardrobe({
        money: save.money - cost,
        unlockedDinoOutfits: [...save.unlockedDinoOutfits, outfitId],
        dinoOutfitsBySpecies: {
          ...save.dinoOutfitsBySpecies,
          [selectedDinoKey]: outfitId,
        },
      })
    }
  }

  const handleApplyDinoOutfitToAll = () => {
    const owned = sandboxUnlockAll || save.unlockedDinoOutfits.includes(previewDinoOutfit)
    if (!owned) return
    soundEngine.playCatchSuccess()
    const nextMap: Record<string, DinoOutfitId> = {
      ...save.dinoOutfitsBySpecies,
      custom: previewDinoOutfit,
    }
    for (const sp of DINO_SPECIES) {
      nextMap[sp.id] = previewDinoOutfit
    }
    for (const custom of save.customDinos) {
      nextMap[custom.id] = previewDinoOutfit
    }
    onUpdateWardrobe({ dinoOutfitsBySpecies: nextMap })
  }

  const equippedForSelectedDino = save.dinoOutfitsBySpecies[selectedDinoKey] ?? 'none'

  return (
    <div className="modal-backdrop" id="modal-character">
      <div className="modal-card character-modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {mode === 'initial'
                ? '🦕 Welcome to Dino Zoo Tycoon!'
                : '👕 Zookeeper & Dino Wardrobe'}
            </h2>
            <p className="modal-subtitle">
              {mode === 'initial'
                ? 'Customize your rounded-blocky zookeeper before entering your Dino Zoo!'
                : 'Style your zookeeper AND dress up all regular & custom dinosaurs!'}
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
            <canvas ref={canvasRef} width={175} height={152} className="character-canvas" />
            {mode === 'wardrobe' && <div className="wallet-pill">💵 ${save.money}</div>}
          </div>

          <div className="character-gender-col">
            {wardrobeTab === 'dino_outfits' && mode === 'wardrobe' ? (
              <>
                <span className="section-mini-label">Choose Regular or Custom Dino</span>
                <select
                  id="select-dino-dress-species"
                  className="text-input"
                  value={selectedDinoKey}
                  onChange={(e) => {
                    const nextKey = e.target.value
                    setSelectedDinoKey(nextKey)
                    setPreviewDinoOutfit(save.dinoOutfitsBySpecies[nextKey] ?? 'none')
                  }}
                >
                  {save.customDinos.length > 0 && (
                    <optgroup label="🧬 Your Custom Dinos">
                      {save.customDinos.map((cd) => (
                        <option key={cd.id} value={cd.id}>
                          🧬 {cd.name} (Custom)
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="🦕 Regular Dinosaurs">
                    {DINO_SPECIES.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.diet === 'herbivore' ? '🌿' : '🥩'} {sp.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <p className="starter-tip">
                  Tap any Dino Outfit below to preview live on your regular or custom dinosaur!
                </p>
                {(sandboxUnlockAll || save.unlockedDinoOutfits.includes(previewDinoOutfit)) && (
                  <button
                    id="btn-apply-outfit-all-dinos"
                    type="button"
                    className="secondary-action-btn"
                    onClick={handleApplyDinoOutfitToAll}
                  >
                    ✨ Equip on ALL Dinosaurs
                  </button>
                )}
              </>
            ) : (
              <>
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
                    Catch wild speckled eggs, hatch <strong>20 rounded-blocky dinos</strong> in your Lab, keep them fed so they don&apos;t faint, and dress them up!
                  </p>
                )}
              </>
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
                🎒 Packs ({COSMETIC_ACCESSORIES.length})
              </button>
              <button
                id="tab-wardrobe-dino-outfits"
                type="button"
                className={`tab-btn ${wardrobeTab === 'dino_outfits' ? 'active' : ''}`}
                onClick={() => setWardrobeTab('dino_outfits')}
              >
                🦖 Dino Outfits ({DINO_OUTFITS.length})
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
                        <CosmeticThumbCanvas
                          kind="outfit"
                          gender={previewGender}
                          skinTone={previewSkin}
                          hairColor={previewHair}
                          hatId={previewHat}
                          outfitId={outfit.id}
                          accessoryId={previewAcc}
                        />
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
                        <CosmeticThumbCanvas
                          kind="hat"
                          gender={previewGender}
                          skinTone={previewSkin}
                          hairColor={previewHair}
                          hatId={hat.id}
                          outfitId={previewOutfit}
                          accessoryId={previewAcc}
                        />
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
                        <CosmeticThumbCanvas
                          kind="pack"
                          gender={previewGender}
                          skinTone={previewSkin}
                          hairColor={previewHair}
                          hatId={previewHat}
                          outfitId={previewOutfit}
                          accessoryId={acc.id}
                        />
                        <span className="cosmetic-name">{acc.name}</span>
                        <span className={`cosmetic-tag ${owned ? 'owned' : canAfford ? 'buyable' : 'locked'}`}>
                          {equipped ? 'Equipped ✓' : owned ? 'Equip' : `$${acc.cost}`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {wardrobeTab === 'dino_outfits' && (
                <div className="cosmetic-strip">
                  {DINO_OUTFITS.map((outfit) => {
                    const owned = sandboxUnlockAll || save.unlockedDinoOutfits.includes(outfit.id)
                    const equipped = equippedForSelectedDino === outfit.id
                    const previewing = previewDinoOutfit === outfit.id
                    const canAfford = save.money >= outfit.cost
                    return (
                      <button
                        key={outfit.id}
                        id={`btn-dino-outfit-${outfit.id}`}
                        type="button"
                        className={`cosmetic-card ${equipped ? 'equipped' : ''} ${previewing ? 'previewing' : ''}`}
                        onClick={() => handleDinoOutfitAction(outfit.id, outfit.cost)}
                      >
                        <span className="cosmetic-emoji">{outfit.badge}</span>
                        <span className="cosmetic-name">{outfit.name}</span>
                        <span className={`cosmetic-tag ${owned ? 'owned' : canAfford ? 'buyable' : 'locked'}`}>
                          {equipped ? 'Worn ✓' : owned ? 'Put On' : `$${outfit.cost}`}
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
