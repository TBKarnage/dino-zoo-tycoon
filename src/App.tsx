import React, { useCallback, useEffect, useState } from 'react'
import { CharacterCreatorModal } from './components/CharacterCreatorModal'
import { CustomDinoModal } from './components/CustomDinoModal'
import { ExhibitDecorModal } from './components/ExhibitDecorModal'
import { HatchWheelModal } from './components/HatchWheelModal'
import { HowToPlayModal } from './components/HowToPlayModal'
import { SettingsModal } from './components/SettingsModal'
import { UpgradeShopModal } from './components/UpgradeShopModal'
import { ZooWorld } from './components/ZooWorld'
import { type AppSettings } from './config/appDefaults'
import {
  DINO_BY_ID,
  DINO_SPECIES,
  MAX_DECOR_PER_PIT,
  MAX_DINOS_PER_PIT,
  RARITY_META,
} from './data/dinos'
import {
  addPlayerXp,
  createInitialSaveState,
  drainDinoHunger,
  feedSingleDino,
  getDinoSellPrice,
  getEnclosureDinoCount,
  getPitIndexForSpecies,
  getXpForNextLevel,
  isCustomDinoLabUnlocked,
} from './engine/progression'
import type {
  CustomDinoConfig,
  DinoSpecies,
  ExhibitDecorId,
  GameSaveState,
  HatchedDino,
  PlayerGender,
  SpeckledEgg,
} from './types/game'
import { navigateBackToHub } from './utils/hubNavigation'
import { soundEngine } from './utils/sound'
import {
  clearGameSave,
  loadAppSettings,
  loadGameSave,
  saveAppSettings,
  saveGameState,
} from './utils/storage'

export const App: React.FC = () => {
  const [save, setSave] = useState<GameSaveState>(() => loadGameSave())
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadAppSettings()
    soundEngine.setEnabled(loaded.soundEnabled)
    return loaded
  })

  const [activeModal, setActiveModal] = useState<
    null | 'wardrobe' | 'shop' | 'custom_lab' | 'settings' | 'help'
  >(null)
  const [wardrobePreset, setWardrobePreset] = useState<{
    tab: 'outfits' | 'hats' | 'packs' | 'dino_outfits'
    speciesId?: string
  }>({ tab: 'outfits' })
  const [decorPitTarget, setDecorPitTarget] = useState<{
    pitIndex: number
    label: string
  } | null>(null)
  const [hatchingSlotIndex, setHatchingSlotIndex] = useState<number | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg)
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur))
    }, 3000)
  }, [])

  useEffect(() => {
    saveGameState(save)
  }, [save])

  const hatchingEgg =
    hatchingSlotIndex !== null ? save.incubators[hatchingSlotIndex]?.egg ?? null : null
  const anyModalOpen =
    !save.hasChosenCharacter ||
    activeModal !== null ||
    decorPitTarget !== null ||
    hatchingEgg !== null

  // Background Incubator Timer Tick
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSave((prev) => {
        const now = Date.now()
        let changed = false
        let newlyReady = false
        const nextIncubators = prev.incubators.map((slot) => {
          if (slot.unlocked && slot.egg && !slot.ready && slot.startedAtMs !== null) {
            if (now - slot.startedAtMs >= slot.durationMs) {
              changed = true
              newlyReady = true
              return { ...slot, ready: true }
            }
          }
          return slot
        })
        if (!changed) return prev
        if (newlyReady) {
          soundEngine.playHatchReadyAlert()
        }
        return { ...prev, incubators: nextIncubators }
      })
    }, 400)
    return () => window.clearInterval(interval)
  }, [])

  // Slower Dinosaur Hunger Drain Tick (faints at 0!)
  useEffect(() => {
    if (anyModalOpen) return
    const interval = window.setInterval(() => {
      setSave((prev) => {
        if (prev.dinos.length === 0) return prev
        return {
          ...prev,
          dinos: drainDinoHunger(prev.dinos, 1),
        }
      })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [anyModalOpen])

  const handleConfirmInitialCharacter = (
    gender: PlayerGender,
    skinTone: string,
    hairColor: string,
  ) => {
    setSave((prev) => ({
      ...prev,
      hasChosenCharacter: true,
      playerGender: gender,
      skinTone,
      hairColor,
    }))
  }

  const handleUpdateWardrobe = (updates: Partial<GameSaveState>) => {
    setSave((prev) => ({ ...prev, ...updates }))
  }

  const handlePlaceEggInIncubator = (slotIndex: number) => {
    setSave((prev) => {
      const slot = prev.incubators[slotIndex]
      if (!slot || !slot.unlocked || slot.egg || prev.eggInventory.length === 0) {
        return prev
      }
      const [eggToPlace, ...restEggs] = prev.eggInventory
      const sp = DINO_BY_ID[eggToPlace.hiddenSpeciesId]
      const durationMs = (sp?.incubationSeconds ?? 14) * 1000
      const nextIncubators = prev.incubators.map((s) =>
        s.index === slotIndex
          ? { ...s, egg: eggToPlace, startedAtMs: Date.now(), durationMs, ready: false }
          : s,
      )
      return {
        ...prev,
        eggInventory: restEggs,
        incubators: nextIncubators,
      }
    })
    showToast('🧪 Egg warming in Hatchery Lab! Watch for the hatch alert!')
  }

  const handleBuyIncubator = (slotIndex: number, cost: number) => {
    setSave((prev) => {
      const slot = prev.incubators[slotIndex]
      if (!slot || slot.unlocked || prev.money < cost) return prev
      soundEngine.playCoin()
      return {
        ...prev,
        money: prev.money - cost,
        incubators: prev.incubators.map((s) =>
          s.index === slotIndex ? { ...s, unlocked: true } : s,
        ),
      }
    })
    showToast(`🧪 Lab Incubator Pod #${slotIndex + 1} unlocked!`)
  }

  const handleBuyEggBagSlot = (newMaxSlots: number, cost: number) => {
    setSave((prev) => {
      if (prev.maxEggSlots >= newMaxSlots || prev.money < cost) return prev
      return {
        ...prev,
        money: prev.money - cost,
        maxEggSlots: newMaxSlots,
      }
    })
    showToast(`🎒 Egg Bag upgraded! You can now carry up to ${newMaxSlots} eggs!`)
  }

  const handleBuyNetUpgrade = (level: number, cost: number) => {
    setSave((prev) => {
      if (prev.netLevel >= level || prev.money < cost) return prev
      return {
        ...prev,
        money: prev.money - cost,
        netLevel: level,
      }
    })
    showToast(`🕸️ Upgraded to Level ${level} Net! Higher catch chance!`)
  }

  const handleBuyExhibitDecorInShop = (decorId: ExhibitDecorId, cost: number) => {
    setSave((prev) => {
      if (prev.unlockedExhibitDecor.includes(decorId) || prev.money < cost) return prev
      return {
        ...prev,
        money: prev.money - cost,
        unlockedExhibitDecor: [...prev.unlockedExhibitDecor, decorId],
      }
    })
    showToast('🌴 Exhibit decoration unlocked! Walk to any dino exhibit & tap Decorate!')
  }

  const handleBuyOrToggleDecorInPit = (pitIndex: number, decorId: ExhibitDecorId, cost: number) => {
    setSave((prev) => {
      const unlocked =
        settings.sandboxUnlockAll || prev.unlockedExhibitDecor.includes(decorId)
      const currentList = prev.exhibitDecorByPit[pitIndex] ?? []
      const alreadyPlaced = currentList.includes(decorId)

      if (alreadyPlaced) {
        return {
          ...prev,
          exhibitDecorByPit: {
            ...prev.exhibitDecorByPit,
            [pitIndex]: currentList.filter((id) => id !== decorId),
          },
        }
      }

      if (currentList.length >= MAX_DECOR_PER_PIT) return prev

      if (!unlocked) {
        if (prev.money < cost) return prev
        soundEngine.playCoin()
        return {
          ...prev,
          money: prev.money - cost,
          unlockedExhibitDecor: [...prev.unlockedExhibitDecor, decorId],
          exhibitDecorByPit: {
            ...prev.exhibitDecorByPit,
            [pitIndex]: [...currentList, decorId],
          },
        }
      }

      return {
        ...prev,
        exhibitDecorByPit: {
          ...prev.exhibitDecorByPit,
          [pitIndex]: [...currentList, decorId],
        },
      }
    })
  }

  const handleEggCaught = useCallback((egg: SpeckledEgg) => {
    setSave((prev) => {
      if (prev.eggInventory.length >= prev.maxEggSlots) return prev
      const xpUpdate = addPlayerXp(prev.level, prev.xp, 16)
      return {
        ...prev,
        eggInventory: [...prev.eggInventory, egg],
        totalEggsCaught: prev.totalEggsCaught + 1,
        level: xpUpdate.level,
        xp: xpUpdate.xp,
      }
    })
  }, [])

  const handleTriggerHatchCutscene = useCallback((slotIndex: number) => {
    setHatchingSlotIndex(slotIndex)
  }, [])

  const handleCompleteHatch = (species: DinoSpecies) => {
    if (hatchingSlotIndex === null) return
    const slotIdx = hatchingSlotIndex
    setHatchingSlotIndex(null)

    setSave((prev) => {
      const pitIndex = getPitIndexForSpecies(species.id, false)
      const countInPit = getEnclosureDinoCount(prev.dinos, pitIndex)
      const unlocked = prev.unlockedSpeciesIds.includes(species.id)
        ? prev.unlockedSpeciesIds
        : [...prev.unlockedSpeciesIds, species.id]
      const xpGain = RARITY_META[species.rarity].hatchXp
      const xpUpdate = addPlayerXp(prev.level, prev.xp, xpGain)
      const clearedIncubators = prev.incubators.map((s) =>
        s.index === slotIdx ? { ...s, egg: null, startedAtMs: null, ready: false } : s,
      )

      if (countInPit >= MAX_DINOS_PER_PIT) {
        const sellVal = getDinoSellPrice(species.id)
        return {
          ...prev,
          money: prev.money + sellVal,
          incubators: clearedIncubators,
          unlockedSpeciesIds: unlocked,
          level: xpUpdate.level,
          xp: xpUpdate.xp,
        }
      }

      const newDino: HatchedDino = {
        id: `dino_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        speciesId: species.id,
        pitIndex,
        hatchedAt: Date.now(),
        happyUntilMs: Date.now() + 20000,
        hunger: 70,
        fainted: false,
      }

      return {
        ...prev,
        incubators: clearedIncubators,
        dinos: [...prev.dinos, newDino],
        unlockedSpeciesIds: unlocked,
        level: xpUpdate.level,
        xp: xpUpdate.xp,
      }
    })
    showToast(`🦕 ${species.name} moved into its enclosure!`)
  }

  const handleSellHatchedDino = (species: DinoSpecies, sellPrice: number) => {
    if (hatchingSlotIndex === null) return
    const slotIdx = hatchingSlotIndex
    setHatchingSlotIndex(null)

    setSave((prev) => {
      const unlocked = prev.unlockedSpeciesIds.includes(species.id)
        ? prev.unlockedSpeciesIds
        : [...prev.unlockedSpeciesIds, species.id]
      const xpGain = RARITY_META[species.rarity].hatchXp
      const xpUpdate = addPlayerXp(prev.level, prev.xp, xpGain)
      return {
        ...prev,
        money: prev.money + sellPrice,
        incubators: prev.incubators.map((s) =>
          s.index === slotIdx ? { ...s, egg: null, startedAtMs: null, ready: false } : s,
        ),
        unlockedSpeciesIds: unlocked,
        level: xpUpdate.level,
        xp: xpUpdate.xp,
      }
    })
    showToast(`💰 Sold ${species.name} for +$${sellPrice}!`)
  }

  const handleSellDinoFromPit = useCallback(
    (pitIndex: number) => {
      let soldName = 'Dinosaur'
      let earned = 0
      setSave((prev) => {
        const idx = prev.dinos.findIndex((d) => d.pitIndex === pitIndex)
        if (idx === -1) return prev
        const target = prev.dinos[idx]
        soldName = target.customConfig
          ? target.customConfig.name
          : (DINO_BY_ID[target.speciesId]?.name ?? 'Dinosaur')
        earned = getDinoSellPrice(target.speciesId, target.customConfig?.ticketValue)
        const nextDinos = [...prev.dinos]
        nextDinos.splice(idx, 1)
        return {
          ...prev,
          money: prev.money + earned,
          dinos: nextDinos,
        }
      })
      if (earned > 0) {
        showToast(`💰 Sold 1 ${soldName} for +$${earned}!`)
      }
    },
    [showToast],
  )

  const handleCreateCustomDino = (customConfig: CustomDinoConfig) => {
    setActiveModal(null)
    const pitIndex = getPitIndexForSpecies('custom', true)
    const currentCount = getEnclosureDinoCount(save.dinos, pitIndex)
    if (currentCount >= MAX_DINOS_PER_PIT) {
      const sellVal = getDinoSellPrice('parasaurolophus', customConfig.ticketValue)
      setSave((prev) => ({
        ...prev,
        money: prev.money + sellVal,
        customDinos: [...prev.customDinos, customConfig],
      }))
      showToast(`🧬 Custom Showcase full (3/3)! Sold ${customConfig.name} for +$${sellVal}!`)
      return
    }

    setSave((prev) => {
      const newDino: HatchedDino = {
        id: `cdino_${Date.now().toString(36)}`,
        speciesId: 'parasaurolophus',
        customConfig,
        pitIndex,
        hatchedAt: Date.now(),
        happyUntilMs: Date.now() + 25000,
        hunger: 70,
        fainted: false,
      }
      return {
        ...prev,
        customDinos: [...prev.customDinos, customConfig],
        dinos: [...prev.dinos, newDino],
      }
    })
    showToast(`🧬 Custom Dino ${customConfig.name} added! Dress it in 👕 Outfits too!`)
  }

  const handleEarnMoneyAndXp = useCallback(
    (moneyDelta: number, xpDelta: number, visitorServed = false, vipServed = false) => {
      setSave((prev) => {
        const xpUpdate = addPlayerXp(prev.level, prev.xp, xpDelta)
        return {
          ...prev,
          money: prev.money + moneyDelta,
          level: xpUpdate.level,
          xp: xpUpdate.xp,
          totalVisitorsServed: prev.totalVisitorsServed + (visitorServed ? 1 : 0),
          totalVipVisits: prev.totalVipVisits + (vipServed ? 1 : 0),
        }
      })
    },
    [],
  )

  const handleFeedPitResult = useCallback(
    (pitIndex: number, success: boolean, amount = 48) => {
      if (!success) return
      let anyRevived = false
      setSave((prev) => {
        const nowMs = Date.now()
        const xpUpdate = addPlayerXp(prev.level, prev.xp, amount >= 30 ? 10 : 3)
        const nextDinos = prev.dinos.map((d) => {
          if (d.pitIndex !== pitIndex) return d
          const res = feedSingleDino(d, amount, nowMs)
          if (res.revived) anyRevived = true
          return res.dino
        })
        return {
          ...prev,
          level: xpUpdate.level,
          xp: xpUpdate.xp,
          dinos: nextDinos,
        }
      })
      if (anyRevived) {
        soundEngine.playCatchSuccess()
        showToast('✨ Fainted dino is 100% full and back to normal!')
      }
    },
    [showToast],
  )

  const handleOpenDinoWardrobe = useCallback((dinoKey: string) => {
    setWardrobePreset({ tab: 'dino_outfits', speciesId: dinoKey })
    setActiveModal('wardrobe')
  }, [])

  const handleOpenPitDecor = useCallback((pitIndex: number, label: string) => {
    setDecorPitTarget({ pitIndex, label })
  }, [])

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    setSettings(nextSettings)
    saveAppSettings(nextSettings)
  }

  const handleRestoreSave = (restored: GameSaveState) => {
    setSave(restored)
    saveGameState(restored)
  }

  const handleResetGame = () => {
    clearGameSave()
    const fresh = createInitialSaveState()
    setSave(fresh)
    saveGameState(fresh)
  }

  const xpNeeded = getXpForNextLevel(save.level)
  const xpPct = Math.min(100, Math.round((save.xp / xpNeeded) * 100))
  const customLabUnlocked = isCustomDinoLabUnlocked(
    save.unlockedSpeciesIds,
    settings.sandboxUnlockAll,
  )
  const discoveredCount = settings.sandboxUnlockAll
    ? DINO_SPECIES.length
    : save.unlockedSpeciesIds.length

  const enclosureCountForSpecies = useCallback(
    (speciesId: string) => {
      const pitIdx = getPitIndexForSpecies(speciesId, false)
      return getEnclosureDinoCount(save.dinos, pitIdx)
    },
    [save.dinos],
  )

  return (
    <div className="app-shell">
      <header className="top-hud">
        <div className="hud-left">
          <button
            id="btn-hub-back"
            type="button"
            className="hub-back-btn"
            onClick={navigateBackToHub}
            title="Return to games.burks.pro Hub"
          >
            ← Hub
          </button>

          <div className="level-badge" id="hud-level" title={`XP: ${save.xp} / ${xpNeeded}`}>
            <span className="level-num">⭐ Lv.{save.level}</span>
            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>

        <div className="hud-center">
          <div className="stat-pill money-pill" id="hud-money">
            💵 <span>${save.money}</span>
          </div>

          <div
            className="stat-pill egg-bag-pill"
            id="hud-egg-slots"
            title="Egg Inventory Slots (Upgradeable up to 5 in Shop!)"
          >
            <span>🥚</span>
            <div className="egg-dots">
              {Array.from({ length: save.maxEggSlots }).map((_, slotIdx) => {
                const hasEgg = slotIdx < save.eggInventory.length
                return (
                  <span
                    key={slotIdx}
                    className={`egg-slot-dot ${hasEgg ? 'filled' : 'empty'}`}
                  />
                )
              })}
            </div>
            <span className="egg-count-label">
              {save.eggInventory.length}/{save.maxEggSlots}
            </span>
          </div>
        </div>

        <div className="hud-right">
          <button
            id="btn-open-shop"
            type="button"
            className="hud-icon-btn"
            onClick={() => {
              soundEngine.playTap()
              setActiveModal('shop')
            }}
          >
            🏪 <span className="btn-label-desktop">Shop</span>
          </button>

          <button
            id="btn-open-wardrobe"
            type="button"
            className="hud-icon-btn"
            onClick={() => {
              soundEngine.playTap()
              setWardrobePreset({ tab: 'outfits' })
              setActiveModal('wardrobe')
            }}
          >
            👕 <span className="btn-label-desktop">Outfits</span>
          </button>

          <button
            id="btn-open-custom-lab"
            type="button"
            className={`hud-icon-btn ${customLabUnlocked ? 'unlocked-lab' : 'locked-lab'}`}
            onClick={() => {
              soundEngine.playTap()
              if (customLabUnlocked) {
                setActiveModal('custom_lab')
              } else {
                showToast(
                  `🧬 Unlock all ${DINO_SPECIES.length} dinosaurs (${discoveredCount}/${DINO_SPECIES.length}) to make Custom Dinos!`,
                )
              }
            }}
          >
            🧬{' '}
            <span className="btn-label-desktop">
              {customLabUnlocked ? 'Custom' : `${discoveredCount}/${DINO_SPECIES.length}`}
            </span>
          </button>

          <button
            id="btn-open-help"
            type="button"
            className="hud-icon-btn"
            aria-label="How to Play"
            onClick={() => {
              soundEngine.playTap()
              setActiveModal('help')
            }}
          >
            ❓ <span className="btn-label-desktop">Help</span>
          </button>

          <button
            id="btn-open-settings"
            type="button"
            className="hud-gear-btn"
            aria-label="Open Settings"
            onClick={() => {
              soundEngine.playTap()
              setActiveModal('settings')
            }}
          >
            ⚙️
          </button>
        </div>
      </header>

      <main className="game-stage">
        <h1 className="sr-only">Dino Zoo Tycoon</h1>
        <ZooWorld
          save={save}
          anyModalOpen={anyModalOpen}
          onPlaceEggInIncubator={handlePlaceEggInIncubator}
          onBuyIncubatorQuick={handleBuyIncubator}
          onTriggerHatchCutscene={handleTriggerHatchCutscene}
          onEggCaught={handleEggCaught}
          onSellDinoFromPit={handleSellDinoFromPit}
          onOpenDinoWardrobe={handleOpenDinoWardrobe}
          onOpenPitDecor={handleOpenPitDecor}
          onEarnMoneyAndXp={handleEarnMoneyAndXp}
          onFeedPitResult={handleFeedPitResult}
        />

        {toastMsg && (
          <div className="floating-toast" id="app-toast">
            {toastMsg}
          </div>
        )}
      </main>

      {!save.hasChosenCharacter && (
        <CharacterCreatorModal
          mode="initial"
          save={save}
          sandboxUnlockAll={settings.sandboxUnlockAll}
          onConfirmInitial={handleConfirmInitialCharacter}
          onUpdateWardrobe={handleUpdateWardrobe}
        />
      )}

      {activeModal === 'wardrobe' && (
        <CharacterCreatorModal
          mode="wardrobe"
          initialTab={wardrobePreset.tab}
          initialDinoSpeciesId={wardrobePreset.speciesId}
          save={save}
          sandboxUnlockAll={settings.sandboxUnlockAll}
          onConfirmInitial={handleConfirmInitialCharacter}
          onUpdateWardrobe={handleUpdateWardrobe}
          onClose={() => setActiveModal(null)}
        />
      )}

      {decorPitTarget && (
        <ExhibitDecorModal
          pitIndex={decorPitTarget.pitIndex}
          pitLabel={decorPitTarget.label}
          save={save}
          sandboxUnlockAll={settings.sandboxUnlockAll}
          onBuyOrToggleDecor={handleBuyOrToggleDecorInPit}
          onClose={() => setDecorPitTarget(null)}
        />
      )}

      {activeModal === 'shop' && (
        <UpgradeShopModal
          save={save}
          sandboxUnlockAll={settings.sandboxUnlockAll}
          onBuyNetUpgrade={handleBuyNetUpgrade}
          onBuyEggBagSlot={handleBuyEggBagSlot}
          onBuyIncubator={handleBuyIncubator}
          onBuyExhibitDecor={handleBuyExhibitDecorInShop}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'custom_lab' && customLabUnlocked && (
        <CustomDinoModal
          onCreateCustomDino={handleCreateCustomDino}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          save={save}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onRestoreSave={handleRestoreSave}
          onResetGame={handleResetGame}
          onOpenHelp={() => setActiveModal('help')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'help' && <HowToPlayModal onClose={() => setActiveModal(null)} />}

      {hatchingEgg && (
        <HatchWheelModal
          egg={hatchingEgg}
          enclosureCountForSpecies={enclosureCountForSpecies}
          dinoOutfitsBySpecies={save.dinoOutfitsBySpecies}
          onCompleteHatch={handleCompleteHatch}
          onSellHatched={handleSellHatchedDino}
        />
      )}
    </div>
  )
}

export default App
