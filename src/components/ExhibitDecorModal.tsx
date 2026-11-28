import React from 'react'
import { EXHIBIT_DECORATIONS, MAX_DECOR_PER_PIT } from '../data/dinos'
import type { ExhibitDecorId, GameSaveState } from '../types/game'
import { soundEngine } from '../utils/sound'

interface ExhibitDecorModalProps {
  pitIndex: number
  pitLabel: string
  save: GameSaveState
  sandboxUnlockAll: boolean
  onBuyOrToggleDecor: (pitIndex: number, decorId: ExhibitDecorId, cost: number) => void
  onClose: () => void
}

export const ExhibitDecorModal: React.FC<ExhibitDecorModalProps> = ({
  pitIndex,
  pitLabel,
  save,
  sandboxUnlockAll,
  onBuyOrToggleDecor,
  onClose,
}) => {
  const placed = save.exhibitDecorByPit[pitIndex] ?? []

  return (
    <div className="modal-backdrop" id="modal-exhibit-decor">
      <div className="modal-card shop-modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">🌴 Decorate {pitLabel}</h2>
            <p className="modal-subtitle">
              Unlock fun rounded-blocky items and place up to {MAX_DECOR_PER_PIT} inside this dinosaur enclosure! ({placed.length}/{MAX_DECOR_PER_PIT} placed)
            </p>
          </div>
          <div className="header-right-cluster">
            <span className="wallet-pill">💵 ${save.money}</span>
            <button id="btn-close-decor" type="button" className="icon-close-btn" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="modal-scroll-body">
          <div className="cosmetic-strip">
            {EXHIBIT_DECORATIONS.map((item) => {
              const unlocked = sandboxUnlockAll || save.unlockedExhibitDecor.includes(item.id)
              const isPlaced = placed.includes(item.id)
              const canAfford = save.money >= item.cost
              const fullAndNotPlaced = !isPlaced && placed.length >= MAX_DECOR_PER_PIT

              return (
                <button
                  key={item.id}
                  id={`btn-decor-${item.id}`}
                  type="button"
                  disabled={!unlocked && !canAfford ? true : fullAndNotPlaced && unlocked}
                  className={`cosmetic-card ${isPlaced ? 'equipped' : ''}`}
                  onClick={() => {
                    soundEngine.playTap()
                    onBuyOrToggleDecor(pitIndex, item.id, item.cost)
                  }}
                >
                  <span className="cosmetic-emoji">{item.badge}</span>
                  <span className="cosmetic-name">{item.name}</span>
                  <span
                    className={`cosmetic-tag ${
                      isPlaced ? 'owned' : unlocked ? 'buyable' : canAfford ? 'buyable' : 'locked'
                    }`}
                  >
                    {isPlaced
                      ? 'Placed ✓ (Remove)'
                      : unlocked
                        ? fullAndNotPlaced
                          ? 'Pit Full (4/4)'
                          : 'Add to Pit'
                        : `Unlock $${item.cost}`}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <button id="btn-done-decor" type="button" className="primary-cta-btn" onClick={onClose}>
          ✓ Done Decorating
        </button>
      </div>
    </div>
  )
}
