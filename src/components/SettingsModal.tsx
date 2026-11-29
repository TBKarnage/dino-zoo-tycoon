import React, { useState } from 'react'
import { APP_NAME, APP_VERSION, type AppSettings } from '../config/appDefaults'
import { decodeSaveBackup, encodeSaveBackup, verifyParentPin } from '../engine/progression'
import type { FeedbackReport, FeedbackType, GameSaveState } from '../types/game'
import type { SpeechRecognitionLike } from '../types/speech'
import { soundEngine } from '../utils/sound'
import { loadFeedbackInbox, saveFeedbackInbox, submitFeedbackReport } from '../utils/storage'

interface SettingsModalProps {
  save: GameSaveState
  settings: AppSettings
  onUpdateSettings: (next: AppSettings) => void
  onRestoreSave: (restored: GameSaveState) => void
  onResetGame: () => void
  onOpenHelp?: () => void
  onClose: () => void
}

const BUG_WHAT_OPTIONS = [
  { icon: '🥶', label: 'Something froze' },
  { icon: '🦕', label: 'Dino acted weird' },
  { icon: '🥚', label: 'Egg or net issue' },
  { icon: '🔊', label: 'Sound problem' },
  { icon: '📱', label: 'Hard to tap' },
  { icon: '❓', label: 'Something else' },
]

const BUG_BEFORE_OPTIONS = [
  { icon: '🕸️', label: 'Catching eggs' },
  { icon: '🎡', label: 'Spinning wheel' },
  { icon: '🥩', label: 'Feeding dinos' },
  { icon: '🚶', label: 'Walking in park' },
  { icon: '👕', label: 'Changing outfit' },
]

const IDEA_QUICK_CHIPS = [
  '🦖 Add a new dinosaur!',
  '🎩 Cool new zookeeper hats!',
  '🌋 New park decorations!',
  '💎 Special VIP events!',
]

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  settings,
  onUpdateSettings,
  onRestoreSave,
  onResetGame,
  onOpenHelp,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'feedback' | 'parent'>('general')

  // Save backup / restore / reset state
  const [backupStatus, setBackupStatus] = useState<string>('')
  const [restoreInput, setRestoreInput] = useState<string>('')
  const [confirmResetStep, setConfirmResetStep] = useState<boolean>(false)

  // Kid-guided Bugs & Ideas state
  const [feedbackMode, setFeedbackMode] = useState<FeedbackType>('bug')
  const [bugWhat, setBugWhat] = useState<string>(BUG_WHAT_OPTIONS[0].label)
  const [bugBefore, setBugBefore] = useState<string>(BUG_BEFORE_OPTIONS[0].label)
  const [feedbackNote, setFeedbackNote] = useState<string>('')
  const [isListening, setIsListening] = useState<boolean>(false)
  const [feedbackBanner, setFeedbackBanner] = useState<string>('')

  // Parent PIN section state (Default PIN is never displayed or hinted!)
  const [pinInput, setPinInput] = useState<string>('')
  const [pinError, setPinError] = useState<string>('')
  const [parentUnlocked, setParentUnlocked] = useState<boolean>(false)
  const [inbox, setInbox] = useState<FeedbackReport[]>(() => loadFeedbackInbox())
  const [webhookDraft, setWebhookDraft] = useState<string>(settings.parentWebhookUrl)
  const [emailDraft, setEmailDraft] = useState<string>(settings.parentEmail)
  const [newPinDraft, setNewPinDraft] = useState<string>('')
  const [parentSavedMsg, setParentSavedMsg] = useState<string>('')

  const SpeechApi =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : undefined

  const handleCopyBackup = async () => {
    soundEngine.playTap()
    const code = encodeSaveBackup(save)
    try {
      await navigator.clipboard.writeText(code)
      setBackupStatus('✅ Save code copied to clipboard!')
    } catch {
      setRestoreInput(code)
      setBackupStatus('📋 Save code placed in the box below—copy it safe!')
    }
  }

  const handleRestore = () => {
    soundEngine.playTap()
    const decoded = decodeSaveBackup(restoreInput)
    if (!decoded) {
      setBackupStatus('⚠️ That save code did not look valid. Please check and try again.')
      return
    }
    onRestoreSave(decoded)
    setBackupStatus('🎉 Park save restored!')
  }

  const handleVoiceToText = () => {
    if (!SpeechApi || isListening) return
    try {
      const rec: SpeechRecognitionLike = new SpeechApi()
      rec.lang = 'en-US'
      rec.interimResults = false
      rec.continuous = false
      setIsListening(true)
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? ''
        if (transcript) {
          setFeedbackNote((prev) => (prev ? `${prev} ${transcript}` : transcript))
        }
      }
      rec.onerror = () => setIsListening(false)
      rec.onend = () => setIsListening(false)
      rec.start()
    } catch {
      setIsListening(false)
    }
  }

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault()
    soundEngine.playCatchSuccess()
    const whatHappened =
      feedbackMode === 'bug' ? bugWhat : feedbackNote.trim() || 'New Dino Zoo Idea'
    const whatDoing = feedbackMode === 'bug' ? bugBefore : 'Sharing an Idea'
    const res = await submitFeedbackReport(
      {
        type: feedbackMode,
        whatHappened,
        whatDoing,
        note: feedbackNote.trim(),
      },
      settings,
    )
    setInbox(loadFeedbackInbox())
    setFeedbackNote('')
    setFeedbackBanner(
      res.sentRemote
        ? '🎉 Thank you! Saved & sent to Parent Inbox!'
        : '🎉 Thank you! Saved to the in-app Parent Inbox!',
    )
  }

  const handleUnlockParent = (e: React.FormEvent) => {
    e.preventDefault()
    if (verifyParentPin(pinInput, settings.parentPin)) {
      soundEngine.playTap()
      setParentUnlocked(true)
      setPinError('')
      setPinInput('')
      setInbox(loadFeedbackInbox())
    } else {
      soundEngine.playFeedWrong()
      setPinError('Incorrect PIN. Please try again.')
    }
  }

  const handleSaveParentConfig = (e: React.FormEvent) => {
    e.preventDefault()
    const updatedPin = newPinDraft.trim().length >= 4 ? newPinDraft.trim() : settings.parentPin
    onUpdateSettings({
      ...settings,
      parentWebhookUrl: webhookDraft.trim(),
      parentEmail: emailDraft.trim(),
      parentPin: updatedPin,
    })
    setNewPinDraft('')
    setParentSavedMsg('✅ Parent settings saved!')
  }

  const handleClearInbox = () => {
    saveFeedbackInbox([])
    setInbox([])
  }

  return (
    <div className="modal-backdrop" id="modal-settings">
      <div className="modal-card settings-modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">⚙️ Settings & Feedback</h2>
            <p className="modal-subtitle">Sound, Save Backup, Bugs & Ideas, and Parent Controls</p>
          </div>
          <button id="btn-close-settings" type="button" className="icon-close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="tab-bar">
          <button
            id="tab-settings-general"
            type="button"
            className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            🎮 Game & Save
          </button>
          <button
            id="tab-settings-feedback"
            type="button"
            className={`tab-btn ${activeTab === 'feedback' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('feedback')
              setFeedbackBanner('')
            }}
          >
            🐞 Bugs & Ideas
          </button>
          <button
            id="tab-settings-parent"
            type="button"
            className={`tab-btn ${activeTab === 'parent' ? 'active' : ''}`}
            onClick={() => setActiveTab('parent')}
          >
            🔒 Parents
          </button>
        </div>

        <div className="modal-scroll-body">
          {activeTab === 'general' && (
            <div className="settings-stack">
              <div className="setting-toggle-row">
                <div>
                  <strong>🔊 Sound Effects</strong>
                  <p>Play cheerful wheel ticks, dino munches, and coin chimes</p>
                </div>
                <button
                  id="btn-toggle-sound"
                  type="button"
                  className={`pill-switch ${settings.soundEnabled ? 'on' : 'off'}`}
                  onClick={() => {
                    const next = !settings.soundEnabled
                    soundEngine.setEnabled(next)
                    if (next) soundEngine.playTap()
                    onUpdateSettings({ ...settings, soundEnabled: next })
                  }}
                >
                  {settings.soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <strong>🧬 Sandbox Unlock All</strong>
                  <p>Unlock all 20 Dino Species, Custom Dino Lab &amp; all Wardrobe items</p>
                </div>
                <button
                  id="btn-toggle-sandbox"
                  type="button"
                  className={`pill-switch ${settings.sandboxUnlockAll ? 'on' : 'off'}`}
                  onClick={() => {
                    soundEngine.playTap()
                    onUpdateSettings({ ...settings, sandboxUnlockAll: !settings.sandboxUnlockAll })
                  }}
                >
                  {settings.sandboxUnlockAll ? 'ON' : 'OFF'}
                </button>
              </div>

              {onOpenHelp && (
                <div className="setting-toggle-row">
                  <div>
                    <strong>📖 How to Play</strong>
                    <p>View controls, egg catching, hatching, and dino care instructions</p>
                  </div>
                  <button
                    id="btn-settings-open-help"
                    type="button"
                    className="secondary-action-btn"
                    onClick={() => {
                      soundEngine.playTap()
                      onOpenHelp()
                    }}
                  >
                    Open Guide
                  </button>
                </div>
              )}

              <div className="settings-panel-box">
                <h3>💾 Save Backup & Restore</h3>
                <p className="small-muted">
                  Copy your Base64 park code to move your zoo to another iPad or browser!
                </p>
                <div className="backup-btn-row">
                  <button
                    id="btn-copy-backup"
                    type="button"
                    className="secondary-action-btn"
                    onClick={handleCopyBackup}
                  >
                    📋 Copy Save Code
                  </button>
                </div>
                <div className="restore-row">
                  <input
                    id="input-restore-backup"
                    type="text"
                    className="text-input"
                    placeholder="Paste save code here..."
                    value={restoreInput}
                    onChange={(e) => setRestoreInput(e.target.value)}
                  />
                  <button
                    id="btn-restore-backup"
                    type="button"
                    className="secondary-action-btn"
                    onClick={handleRestore}
                  >
                    Restore
                  </button>
                </div>
                {backupStatus && <p className="status-note">{backupStatus}</p>}
              </div>

              <div className="settings-panel-box danger-zone">
                <h3>🔄 Start Over</h3>
                <p className="small-muted">Want to start a brand-new Dino Zoo from Level 1?</p>
                {!confirmResetStep ? (
                  <button
                    id="btn-reset-game"
                    type="button"
                    className="danger-btn"
                    onClick={() => setConfirmResetStep(true)}
                  >
                    Start Over / Reset Zoo
                  </button>
                ) : (
                  <div className="confirm-reset-row">
                    <button
                      id="btn-confirm-reset"
                      type="button"
                      className="danger-btn solid"
                      onClick={() => {
                        setConfirmResetStep(false)
                        onResetGame()
                        onClose()
                      }}
                    >
                      ⚠️ Tap Again to Erase & Restart
                    </button>
                    <button
                      type="button"
                      className="secondary-action-btn"
                      onClick={() => setConfirmResetStep(false)}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <form className="feedback-form" onSubmit={handleSubmitFeedback}>
              <div className="feedback-mode-switch">
                <button
                  id="tab-report-bug"
                  type="button"
                  className={`choice-pill-btn ${feedbackMode === 'bug' ? 'selected' : ''}`}
                  onClick={() => setFeedbackMode('bug')}
                >
                  🐞 Report a Bug
                </button>
                <button
                  id="tab-share-idea"
                  type="button"
                  className={`choice-pill-btn ${feedbackMode === 'idea' ? 'selected' : ''}`}
                  onClick={() => setFeedbackMode('idea')}
                >
                  💡 Share an Idea
                </button>
              </div>

              {feedbackMode === 'bug' ? (
                <>
                  <label className="section-mini-label">1. What went wrong?</label>
                  <div className="kid-icon-grid">
                    {BUG_WHAT_OPTIONS.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        className={`kid-icon-card ${bugWhat === opt.label ? 'selected' : ''}`}
                        onClick={() => setBugWhat(opt.label)}
                      >
                        <span className="kid-big-icon">{opt.icon}</span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>

                  <label className="section-mini-label">2. What were you doing right before?</label>
                  <div className="kid-icon-grid">
                    {BUG_BEFORE_OPTIONS.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        className={`kid-icon-card ${bugBefore === opt.label ? 'selected' : ''}`}
                        onClick={() => setBugBefore(opt.label)}
                      >
                        <span className="kid-big-icon">{opt.icon}</span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <label className="section-mini-label">Tap a fun starter or type your own idea!</label>
                  <div className="chip-wrap">
                    {IDEA_QUICK_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        className="mini-chip"
                        onClick={() =>
                          setFeedbackNote((prev) => (prev ? `${prev} ${chip}` : chip))
                        }
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <label className="section-mini-label">
                {feedbackMode === 'bug' ? '3. Extra details (optional):' : 'Tell us your awesome idea:'}
              </label>
              <div className="voice-textarea-wrap">
                <textarea
                  id="textarea-feedback-note"
                  className="text-area"
                  rows={2}
                  placeholder={
                    feedbackMode === 'bug'
                      ? 'Tell us what happened...'
                      : 'What dinosaur or feature would make Dino Zoo even cooler?'
                  }
                  value={feedbackNote}
                  onChange={(e) => setFeedbackNote(e.target.value)}
                />
                {SpeechApi && (
                  <button
                    id="btn-voice-dictate"
                    type="button"
                    className={`voice-mic-btn ${isListening ? 'listening' : ''}`}
                    onClick={handleVoiceToText}
                  >
                    {isListening ? '🎙️ Listening...' : '🎤 Speak'}
                  </button>
                )}
              </div>

              <button id="btn-submit-feedback" type="submit" className="primary-cta-btn">
                {feedbackMode === 'bug' ? '🚀 Send Bug Report' : '✨ Send My Idea'}
              </button>

              {feedbackBanner && (
                <p className="status-note" id="feedback-status-banner">
                  {feedbackBanner}
                </p>
              )}
            </form>
          )}

          {activeTab === 'parent' && (
            <div className="parent-section">
              {!parentUnlocked ? (
                <form className="pin-gate-box" onSubmit={handleUnlockParent}>
                  <h3>🔒 Parent Area</h3>
                  <p className="small-muted">Enter your Parent PIN to view reports and notification settings.</p>
                  <div className="pin-row">
                    <input
                      id="input-parent-pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      className="text-input pin-input"
                      placeholder="Enter PIN"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                    />
                    <button id="btn-unlock-parent" type="submit" className="primary-cta-btn compact">
                      Unlock
                    </button>
                  </div>
                  {pinError && <p className="error-note">{pinError}</p>}
                </form>
              ) : (
                <div className="parent-unlocked-stack" id="parent-controls-unlocked">
                  <form className="settings-panel-box" onSubmit={handleSaveParentConfig}>
                    <h3>📡 Parent Notifications & PIN</h3>
                    <label className="field-label">
                      Telegram / Webhook URL
                      <input
                        id="input-parent-webhook"
                        type="url"
                        className="text-input"
                        placeholder="https://..."
                        value={webhookDraft}
                        onChange={(e) => setWebhookDraft(e.target.value)}
                      />
                    </label>
                    <label className="field-label">
                      Parent Email
                      <input
                        id="input-parent-email"
                        type="email"
                        className="text-input"
                        placeholder="parent@example.com"
                        value={emailDraft}
                        onChange={(e) => setEmailDraft(e.target.value)}
                      />
                    </label>
                    <label className="field-label">
                      Change Parent PIN (leave blank to keep current)
                      <input
                        id="input-new-pin"
                        type="password"
                        inputMode="numeric"
                        className="text-input"
                        placeholder="New 4+ digit PIN"
                        value={newPinDraft}
                        onChange={(e) => setNewPinDraft(e.target.value)}
                      />
                    </label>
                    <button id="btn-save-parent" type="submit" className="secondary-action-btn">
                      Save Parent Settings
                    </button>
                    {parentSavedMsg && <p className="status-note">{parentSavedMsg}</p>}
                  </form>

                  <div className="settings-panel-box">
                    <div className="inbox-header-row">
                      <h3>📬 Saved Bugs & Ideas ({inbox.length})</h3>
                      {inbox.length > 0 && (
                        <button
                          id="btn-clear-inbox"
                          type="button"
                          className="danger-btn small"
                          onClick={handleClearInbox}
                        >
                          Clear All
                        </button>
                      )}
                    </div>
                    {inbox.length === 0 ? (
                      <p className="small-muted">No reports saved on this device yet.</p>
                    ) : (
                      <div className="inbox-list">
                        {inbox.map((item) => (
                          <div key={item.id} className="inbox-item">
                            <div className="inbox-item-top">
                              <strong>
                                {item.type === 'bug' ? '🐞 Bug' : '💡 Idea'}: {item.whatHappened}
                              </strong>
                              <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                            </div>
                            <div className="small-muted">Context: {item.whatDoing}</div>
                            {item.note && <div className="inbox-note">“{item.note}”</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="settings-version-footer" id="settings-version-footer">
          {APP_NAME} v{APP_VERSION}
        </div>
      </div>
    </div>
  )
}
