import React, { useState } from 'react'
import {
  DINO_SPECIES,
  EGG_BAG_UPGRADES,
  EXHIBIT_PLOTS,
  NET_TIERS,
  RARITY_META,
} from '../data/dinos'
import { getCatchChancePct, getTierProbabilitiesForLevel } from '../engine/progression'
import type { GameSaveState, RarityTier } from '../types/game'
import { soundEngine } from '../utils/sound'

interface UpgradeShopModalProps {
  save: GameSaveState
  sandboxUnlockAll: boolean
  onBuyNetUpgrade: (level: number, cost: number) => void
  onBuyEggBagSlot: (newMaxSlots: number, cost: number) => void
  onBuyExhibitPit: (pitIndex: number, cost: number) => void
  onBuyIncubator: (slotIndex: number, cost: number) => void
  onClose: () => void
}

export const UpgradeShopModal: React.FC<UpgradeShopModalProps> = ({
  save,
  sandboxUnlockAll,
  onBuyNetUpgrade,
  onBuyEggBagSlot,
  onBuyExhibitPit,
  onBuyIncubator,
  onClose,
}) => {
  const [tab, setTab] = useState<'gear' | 'exhibits' | 'incubators' | 'dinopedia'>('gear')
  const levelOdds = getTierProbabilitiesForLevel(save.level)

  const herbivorePlots = EXHIBIT_PLOTS.filter((p) => p.section === 'herbivore')
  const carnivorePlots = EXHIBIT_PLOTS.filter((p) => p.section === 'carnivore')

  return (
    <div className="modal-backdrop" id="modal-shop">
      <div className="modal-card shop-modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🏪 Dino Zoo Shop &amp; Dinopedia</h2>
            <p className="modal-subtitle">
              Upgrade nets &amp; egg slots (up to 5), expand exhibits, buy lab incubators &amp; track 20 dinos!
            </p>
          </div>
          <div className="header-right-cluster">
            <span className="wallet-pill">💵 ${save.money}</span>
            <button id="btn-close-shop" type="button" className="icon-close-btn" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="tab-bar">
          <button
            id="tab-shop-gear"
            type="button"
            className={`tab-btn ${tab === 'gear' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playTap()
              setTab('gear')
            }}
          >
            🕸️ Nets &amp; Egg Bag
          </button>
          <button
            id="tab-shop-exhibits"
            type="button"
            className={`tab-btn ${tab === 'exhibits' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playTap()
              setTab('exhibits')
            }}
          >
            🏞️ Exhibits ({save.unlockedPits.length}/{EXHIBIT_PLOTS.length})
          </button>
          <button
            id="tab-shop-incubators"
            type="button"
            className={`tab-btn ${tab === 'incubators' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playTap()
              setTab('incubators')
            }}
          >
            🧪 Lab Pods
          </button>
          <button
            id="tab-shop-dinopedia"
            type="button"
            className={`tab-btn ${tab === 'dinopedia' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playTap()
              setTab('dinopedia')
            }}
          >
            📖 Dinopedia ({sandboxUnlockAll ? DINO_SPECIES.length : save.unlockedSpeciesIds.length}/
            {DINO_SPECIES.length})
          </button>
        </div>

        <div className="modal-scroll-body">
          {tab === 'gear' && (
            <div className="shop-list">
              <div className="shop-section-heading">🎒 Egg Inventory Bag Slots (Up to 5 Total)</div>
              {EGG_BAG_UPGRADES.map((upg) => {
                const owned = save.maxEggSlots >= upg.slots
                const isNext = save.maxEggSlots + 1 === upg.slots
                const canAfford = save.money >= upg.cost
                return (
                  <div key={upg.slots} className={`shop-row ${owned ? 'current-tier' : ''}`}>
                    <div
                      className="net-swatch"
                      style={{ backgroundColor: '#fef3c7', borderColor: '#f59e0b' }}
                    >
                      🎒
                    </div>
                    <div className="shop-row-info">
                      <div className="shop-row-title">{upg.name}</div>
                      <div className="shop-row-desc">
                        Hold up to <strong>{upg.slots} wild dino eggs</strong> in your inventory at once!
                      </div>
                    </div>
                    {owned ? (
                      <span className="status-badge owned">Unlocked ✓</span>
                    ) : (
                      <button
                        id={`btn-buy-egg-slot-${upg.slots}`}
                        type="button"
                        className="buy-btn"
                        disabled={!isNext || !canAfford}
                        onClick={() => {
                          soundEngine.playCoin()
                          onBuyEggBagSlot(upg.slots, upg.cost)
                        }}
                      >
                        {isNext ? `Buy $${upg.cost}` : 'Buy Slot #4 First'}
                      </button>
                    )}
                  </div>
                )
              })}

              <div className="shop-section-heading" style={{ marginTop: 6 }}>
                🕸️ Egg Catching Nets
              </div>
              {NET_TIERS.map((net) => {
                const owned = save.netLevel >= net.level
                const isNext = net.level === save.netLevel + 1
                const canAfford = save.money >= net.cost
                return (
                  <div
                    key={net.level}
                    className={`shop-row ${save.netLevel === net.level ? 'current-tier' : ''}`}
                  >
                    <div
                      className="net-swatch"
                      style={{ backgroundColor: net.meshColor, borderColor: net.rimColor }}
                    >
                      🕸️
                    </div>
                    <div className="shop-row-info">
                      <div className="shop-row-title">
                        Lv.{net.level} {net.name}
                      </div>
                      <div className="shop-row-desc">
                        +{net.bonusCatchPct}% Catch Bonus • Common:{' '}
                        {getCatchChancePct('parasaurolophus', net.level)}% | Legendary:{' '}
                        {getCatchChancePct('trex', net.level)}% | Mythic:{' '}
                        {getCatchChancePct('spinosaurus', net.level)}%
                      </div>
                    </div>
                    {owned ? (
                      <span className="status-badge owned">
                        {save.netLevel === net.level ? 'Equipped ✓' : 'Unlocked'}
                      </span>
                    ) : (
                      <button
                        id={`btn-buy-net-${net.level}`}
                        type="button"
                        className="buy-btn"
                        disabled={!isNext || !canAfford}
                        onClick={() => {
                          soundEngine.playCoin()
                          onBuyNetUpgrade(net.level, net.cost)
                        }}
                      >
                        {isNext ? `Buy $${net.cost}` : 'Unlock Prev First'}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {tab === 'exhibits' && (
            <div className="shop-list">
              <div className="shop-section-heading">🌿 West Wing — Herbivore Valley Exhibits</div>
              {herbivorePlots.map((plot) => {
                const owned = save.unlockedPits.includes(plot.index)
                const nextLocked = herbivorePlots.find((p) => !save.unlockedPits.includes(p.index))
                const isNext = nextLocked?.index === plot.index
                const canAfford = save.money >= plot.buyCost
                const dinoCount = save.dinos.filter((d) => d.pitIndex === plot.index).length
                return (
                  <div key={plot.index} className={`shop-row ${owned ? 'current-tier' : ''}`}>
                    <div
                      className="net-swatch"
                      style={{ backgroundColor: '#dcfce7', borderColor: '#16a34a' }}
                    >
                      🌿
                    </div>
                    <div className="shop-row-info">
                      <div className="shop-row-title">{plot.name}</div>
                      <div className="shop-row-desc">
                        {owned
                          ? `Open in Herbivore Valley (${dinoCount}/3 dinos)`
                          : 'Expand Herbivore Valley to house up to 3 more plant-eating dinos!'}
                      </div>
                    </div>
                    {owned ? (
                      <span className="status-badge owned">Open ✓</span>
                    ) : (
                      <button
                        id={`btn-buy-pit-${plot.index}`}
                        type="button"
                        className="buy-btn"
                        disabled={!isNext || !canAfford}
                        onClick={() => {
                          soundEngine.playCoin()
                          onBuyExhibitPit(plot.index, plot.buyCost)
                        }}
                      >
                        {isNext ? `Buy $${plot.buyCost}` : 'Locked'}
                      </button>
                    )}
                  </div>
                )
              })}

              <div className="shop-section-heading" style={{ marginTop: 8 }}>
                🥩 East Wing — Carnivore Canyon Exhibits
              </div>
              {carnivorePlots.map((plot) => {
                const owned = save.unlockedPits.includes(plot.index)
                const nextLocked = carnivorePlots.find((p) => !save.unlockedPits.includes(p.index))
                const isNext = nextLocked?.index === plot.index
                const canAfford = save.money >= plot.buyCost
                const dinoCount = save.dinos.filter((d) => d.pitIndex === plot.index).length
                return (
                  <div key={plot.index} className={`shop-row ${owned ? 'current-tier' : ''}`}>
                    <div
                      className="net-swatch"
                      style={{ backgroundColor: '#fee2e2', borderColor: '#dc2626' }}
                    >
                      🥩
                    </div>
                    <div className="shop-row-info">
                      <div className="shop-row-title">{plot.name}</div>
                      <div className="shop-row-desc">
                        {owned
                          ? `Open in Carnivore Canyon (${dinoCount}/3 dinos)`
                          : 'Expand Carnivore Canyon to house up to 3 more meat-eating dinos!'}
                      </div>
                    </div>
                    {owned ? (
                      <span className="status-badge owned">Open ✓</span>
                    ) : (
                      <button
                        id={`btn-buy-pit-${plot.index}`}
                        type="button"
                        className="buy-btn"
                        disabled={!isNext || !canAfford}
                        onClick={() => {
                          soundEngine.playCoin()
                          onBuyExhibitPit(plot.index, plot.buyCost)
                        }}
                      >
                        {isNext ? `Buy $${plot.buyCost}` : 'Locked'}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {tab === 'incubators' && (
            <div className="shop-list">
              <div className="shop-section-heading">🧪 Hatchery Lab Incubator Pods</div>
              {save.incubators.map((slot) => {
                const nextLockedIndex = save.incubators.find((s) => !s.unlocked)?.index
                const isNext = slot.index === nextLockedIndex
                const canAfford = save.money >= slot.buyCost
                return (
                  <div key={slot.index} className="shop-row">
                    <div
                      className="net-swatch"
                      style={{ backgroundColor: '#e0f2fe', borderColor: '#0284c7' }}
                    >
                      🧪
                    </div>
                    <div className="shop-row-info">
                      <div className="shop-row-title">Lab Incubator Pod #{slot.index + 1}</div>
                      <div className="shop-row-desc">
                        {slot.unlocked
                          ? slot.egg
                            ? slot.ready
                              ? 'Ready to hatch in the Hatchery Lab!'
                              : 'Currently warming a mystery egg...'
                            : 'Unlocked & ready in the Hatchery Lab!'
                          : 'Add another high-tech incubator pod to your Hatchery Lab!'}
                      </div>
                    </div>
                    {slot.unlocked ? (
                      <span className="status-badge owned">Owned ✓</span>
                    ) : (
                      <button
                        id={`btn-buy-incubator-${slot.index}`}
                        type="button"
                        className="buy-btn"
                        disabled={!isNext || !canAfford}
                        onClick={() => {
                          soundEngine.playCoin()
                          onBuyIncubator(slot.index, slot.buyCost)
                        }}
                      >
                        {isNext ? `Buy $${slot.buyCost}` : 'Locked'}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {tab === 'dinopedia' && (
            <div className="dinopedia-section">
              <div className="odds-banner">
                <strong>🎯 Your Level {save.level} Wild Egg Odds:</strong>{' '}
                {(['common', 'rare', 'epic', 'legendary', 'mythic'] as RarityTier[]).map((tier) => (
                  <span
                    key={tier}
                    className="odds-chip"
                    style={{ borderColor: RARITY_META[tier].color }}
                  >
                    {RARITY_META[tier].label}: {Math.round(levelOdds[tier] * 100)}%
                  </span>
                ))}
              </div>
              <div className="dinopedia-grid">
                {DINO_SPECIES.map((sp) => {
                  const unlocked = sandboxUnlockAll || save.unlockedSpeciesIds.includes(sp.id)
                  const rMeta = RARITY_META[sp.rarity]
                  return (
                    <div
                      key={sp.id}
                      className={`dino-dex-card ${unlocked ? 'unlocked' : 'mystery'}`}
                    >
                      <div className="dino-dex-top">
                        <span
                          className="dex-rarity-tag"
                          style={{ color: rMeta.color, backgroundColor: rMeta.bg }}
                        >
                          {'★'.repeat(sp.stars)} {rMeta.label}
                        </span>
                        <span className="dex-level-req">Lv.{sp.minLevel}+</span>
                      </div>
                      <div className="dino-dex-name">{unlocked ? sp.name : '??? Mystery Dino'}</div>
                      <div className="dino-dex-sub">
                        {unlocked
                          ? `${sp.diet === 'herbivore' ? '🌿 Herbivore Valley' : '🥩 Carnivore Canyon'} • $${sp.baseTicketValue}/visit`
                          : 'Hatch this species to reveal its name & cool fact!'}
                      </div>
                      {unlocked && <p className="dino-dex-fact">{sp.fact}</p>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
