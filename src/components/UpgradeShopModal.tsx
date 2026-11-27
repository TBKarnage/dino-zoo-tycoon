import React, { useState } from 'react'
import { DINO_SPECIES, NET_TIERS, RARITY_META } from '../data/dinos'
import { getCatchChancePct, getTierProbabilitiesForLevel } from '../engine/progression'
import type { GameSaveState, RarityTier } from '../types/game'
import { soundEngine } from '../utils/sound'

interface UpgradeShopModalProps {
  save: GameSaveState
  sandboxUnlockAll: boolean
  onBuyNetUpgrade: (level: number, cost: number) => void
  onBuyIncubator: (slotIndex: number, cost: number) => void
  onClose: () => void
}

export const UpgradeShopModal: React.FC<UpgradeShopModalProps> = ({
  save,
  sandboxUnlockAll,
  onBuyNetUpgrade,
  onBuyIncubator,
  onClose,
}) => {
  const [tab, setTab] = useState<'nets' | 'incubators' | 'dinopedia'>('nets')
  const levelOdds = getTierProbabilitiesForLevel(save.level)

  return (
    <div className="modal-backdrop" id="modal-shop">
      <div className="modal-card shop-modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🏪 Dino Zoo Upgrades & Dinopedia</h2>
            <p className="modal-subtitle">
              Upgrade your net to catch rarer eggs, add incubators, and track all 12 species!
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
            id="tab-shop-nets"
            type="button"
            className={`tab-btn ${tab === 'nets' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playTap()
              setTab('nets')
            }}
          >
            🕸️ Net Quality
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
            🥚 Incubators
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
          {tab === 'nets' && (
            <div className="shop-list">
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
                        +{net.bonusCatchPct}% Egg Catch Bonus • Common:{' '}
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

          {tab === 'incubators' && (
            <div className="shop-list">
              {save.incubators.map((slot) => {
                const nextLockedIndex = save.incubators.find((s) => !s.unlocked)?.index
                const isNext = slot.index === nextLockedIndex
                const canAfford = save.money >= slot.buyCost
                return (
                  <div key={slot.index} className="shop-row">
                    <div className="net-swatch" style={{ backgroundColor: '#fef3c7', borderColor: '#f59e0b' }}>
                      🥚
                    </div>
                    <div className="shop-row-info">
                      <div className="shop-row-title">Incubator Pod #{slot.index + 1}</div>
                      <div className="shop-row-desc">
                        {slot.unlocked
                          ? slot.egg
                            ? slot.ready
                              ? 'Ready to hatch right now!'
                              : 'Currently warming an egg...'
                            : 'Unlocked & ready for an egg!'
                          : 'Warm more mystery eggs at the same time in your park!'}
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
                          ? `${sp.diet === 'herbivore' ? '🌿 Vegetarian' : '🥩 Carnivore'} • $${sp.baseTicketValue}/visit`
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
