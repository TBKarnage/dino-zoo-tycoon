import React, { useState } from 'react'
import { soundEngine } from '../utils/sound'

interface HowToPlayModalProps {
  onClose: () => void
}

type HelpTab = 'basics' | 'tips'

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<HelpTab>('basics')

  return (
    <div className="modal-backdrop" id="modal-how-to-play">
      <div className="modal-card help-modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">📖 How to Play Dino Zoo Tycoon</h2>
            <p className="modal-subtitle">
              Catch wild eggs, hatch dinosaurs, feed them right, and grow your park!
            </p>
          </div>
          <button
            id="btn-close-help"
            type="button"
            className="icon-close-btn"
            aria-label="Close How to Play"
            onClick={() => {
              soundEngine.playTap()
              onClose()
            }}
          >
            ✕
          </button>
        </div>

        <div className="tab-bar">
          <button
            id="tab-help-basics"
            type="button"
            className={`tab-btn ${tab === 'basics' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playTap()
              setTab('basics')
            }}
          >
            🗺️ Zoo Basics
          </button>
          <button
            id="tab-help-tips"
            type="button"
            className={`tab-btn ${tab === 'tips' ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playTap()
              setTab('tips')
            }}
          >
            🌟 Pro Tips &amp; Upgrades
          </button>
        </div>

        <div className="modal-scroll-body">
          {tab === 'basics' ? (
            <div className="help-stack">
              <div className="help-controls-banner">
                <div className="help-controls-title">🕹️ Moving Around</div>
                <div className="help-controls-grid">
                  <div className="help-control-chip">
                    <span>📱</span>
                    <div>
                      <strong>Touch / iPad</strong>
                      <p>Drag the bottom-left joystick or tap anywhere on the ground!</p>
                    </div>
                  </div>
                  <div className="help-control-chip">
                    <span>⌨️</span>
                    <div>
                      <strong>Keyboard</strong>
                      <p>Use Arrow Keys or WASD to walk around the park.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="help-step-card step-egg">
                <div className="help-step-badge">1</div>
                <div className="help-step-body">
                  <h3>🥚 Catch Wild Dino Eggs</h3>
                  <p>
                    Tap <strong>🥚 Go Catch Eggs!</strong> in the bottom-right corner to explore a
                    wild biome. Walk next to a speckled egg and tap <strong>🕸️ Throw Net!</strong>{' '}
                    to try catching it.
                  </p>
                </div>
              </div>

              <div className="help-step-card step-lab">
                <div className="help-step-badge">2</div>
                <div className="help-step-body">
                  <h3>🧪 Incubate &amp; Hatch!</h3>
                  <p>
                    Head to the <strong>🧪 Hatchery Lab</strong> and walk up to an empty Incubator
                    Pod to place your egg. When the timer finishes, walk near the glowing pod to
                    spin the <strong>🎡 Hatching Wheel</strong>!
                  </p>
                </div>
              </div>

              <div className="help-step-card step-feed">
                <div className="help-step-badge">3</div>
                <div className="help-step-body">
                  <h3>🥬 Feed Veggies or 🥩 Meat</h3>
                  <p>
                    Walk to any exhibit sign in the park to see your dinos.{' '}
                    <strong>Herbivores</strong> eat <strong>🌿 Veggies</strong> and{' '}
                    <strong>Carnivores</strong> eat <strong>🥩 Meat</strong>. Keep them fed so
                    they don&apos;t faint!
                  </p>
                </div>
              </div>

              <div className="help-step-card step-cash">
                <div className="help-step-badge">4</div>
                <div className="help-step-body">
                  <h3>💵 Visitors &amp; Ticket Cash</h3>
                  <p>
                    Awake, fed dinosaurs attract <strong>Zoo Visitors</strong> who pay ticket cash!
                    Keep an eye out for <strong>🌟 VIP Visitors</strong> — walk over any bonus cash
                    they drop to collect it.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="help-stack">
              <div className="help-tip-card">
                <div className="help-tip-icon">🕸️</div>
                <div>
                  <h4>Upgrade Your Net &amp; Egg Bag</h4>
                  <p>
                    Open the <strong>🏪 Shop</strong> to buy stronger nets (better catch rates for
                    Rare, Epic, Legendary &amp; Mythic eggs!), extra Egg Bag slots (up to 5 eggs),
                    and more Incubator Pods.
                  </p>
                </div>
              </div>

              <div className="help-tip-card">
                <div className="help-tip-icon">😵</div>
                <div>
                  <h4>What if a Dino Faints?</h4>
                  <p>
                    If a dinosaur&apos;s hunger drops to <strong>0%</strong>, it faints and stops
                    earning ticket cash. Feed it the right food back to <strong>100%</strong> to
                    wake it right up!
                  </p>
                </div>
              </div>

              <div className="help-tip-card">
                <div className="help-tip-icon">👕</div>
                <div>
                  <h4>Dress Up &amp; Decorate</h4>
                  <p>
                    Tap <strong>👕 Outfits</strong> to customize your Zookeeper or put fun hats and
                    costumes on your dinosaurs! Walk to any exhibit and tap{' '}
                    <strong>🌴 Decorate</strong> to add trees, pools, and rocks.
                  </p>
                </div>
              </div>

              <div className="help-tip-card">
                <div className="help-tip-icon">🧬</div>
                <div>
                  <h4>Unlock the Custom Dino Lab</h4>
                  <p>
                    Discover all <strong>20 dinosaur species</strong> (or enable{' '}
                    <strong>Sandbox Unlock All</strong> in ⚙️ Settings) to unlock the{' '}
                    <strong>🧬 Custom Dino Lab</strong> and design your own species!
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          id="btn-help-got-it"
          type="button"
          className="primary-cta-btn"
          onClick={() => {
            soundEngine.playCatchSuccess()
            onClose()
          }}
        >
          🦖 Got It — Let&apos;s Play!
        </button>
      </div>
    </div>
  )
}
