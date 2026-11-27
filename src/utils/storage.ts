import { APP_DEFAULT_SETTINGS, APP_NAME, APP_VERSION, type AppSettings } from '../config/appDefaults'
import { createInitialSaveState } from '../engine/progression'
import type { FeedbackReport, GameSaveState } from '../types/game'

const SAVE_KEY = 'dino_zoo_tycoon_save_v1'
const SETTINGS_KEY = 'dino_zoo_tycoon_settings_v1'
const FEEDBACK_KEY = 'dino_zoo_tycoon_feedback_v1'

const memoryFallback = new Map<string, string>()

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return memoryFallback.get(key) ?? null
  }
}

function safeSetItem(key: string, value: string): void {
  memoryFallback.set(key, value)
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Ignore storage quota or sandboxed iframe restriction
  }
}

function safeRemoveItem(key: string): void {
  memoryFallback.delete(key)
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignore sandboxed iframe restriction
  }
}

export function loadGameSave(): GameSaveState {
  try {
    const raw = safeGetItem(SAVE_KEY)
    if (!raw) return createInitialSaveState()
    const parsed = JSON.parse(raw) as Partial<GameSaveState>
    const base = createInitialSaveState()
    return {
      ...base,
      ...parsed,
      incubators:
        Array.isArray(parsed.incubators) && parsed.incubators.length === 4
          ? parsed.incubators
          : base.incubators,
      eggInventory: Array.isArray(parsed.eggInventory) ? parsed.eggInventory : base.eggInventory,
      dinos: Array.isArray(parsed.dinos) ? parsed.dinos : base.dinos,
      unlockedSpeciesIds: Array.isArray(parsed.unlockedSpeciesIds)
        ? parsed.unlockedSpeciesIds
        : base.unlockedSpeciesIds,
      customDinos: Array.isArray(parsed.customDinos) ? parsed.customDinos : base.customDinos,
      unlockedHats: Array.isArray(parsed.unlockedHats) ? parsed.unlockedHats : base.unlockedHats,
      unlockedOutfits: Array.isArray(parsed.unlockedOutfits)
        ? parsed.unlockedOutfits
        : base.unlockedOutfits,
    }
  } catch {
    return createInitialSaveState()
  }
}

export function saveGameState(state: GameSaveState): void {
  try {
    safeSetItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // No-op
  }
}

export function clearGameSave(): void {
  safeRemoveItem(SAVE_KEY)
}

export function loadAppSettings(): AppSettings {
  try {
    const raw = safeGetItem(SETTINGS_KEY)
    if (!raw) return { ...APP_DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    return {
      ...APP_DEFAULT_SETTINGS,
      ...parsed,
      parentPin:
        typeof parsed.parentPin === 'string' && parsed.parentPin.trim().length > 0
          ? parsed.parentPin.trim()
          : APP_DEFAULT_SETTINGS.parentPin,
    }
  } catch {
    return { ...APP_DEFAULT_SETTINGS }
  }
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    safeSetItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // No-op
  }
}

export function loadFeedbackInbox(): FeedbackReport[] {
  try {
    const raw = safeGetItem(FEEDBACK_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as FeedbackReport[]) : []
  } catch {
    return []
  }
}

export function saveFeedbackInbox(items: FeedbackReport[]): void {
  try {
    safeSetItem(FEEDBACK_KEY, JSON.stringify(items))
  } catch {
    // No-op
  }
}

export async function submitFeedbackReport(
  reportInput: Omit<FeedbackReport, 'id' | 'createdAt' | 'appVersion'>,
  settings: AppSettings,
): Promise<{ savedLocally: boolean; sentRemote: boolean }> {
  const report: FeedbackReport = {
    ...reportInput,
    id: `fb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    appVersion: APP_VERSION,
  }

  const inbox = loadFeedbackInbox()
  saveFeedbackInbox([report, ...inbox])

  let sentRemote = false
  const webhook = settings.parentWebhookUrl.trim()
  if (webhook) {
    try {
      const summary =
        report.type === 'bug'
          ? `🐞 [${APP_NAME} v${APP_VERSION}] Bug: ${report.whatHappened} | Doing: ${report.whatDoing}${report.note ? ` | Note: ${report.note}` : ''}`
          : `💡 [${APP_NAME} v${APP_VERSION}] Idea: ${report.whatHappened}${report.note ? ` | Details: ${report.note}` : ''}`

      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: summary,
          game: APP_NAME,
          version: APP_VERSION,
          parentEmail: settings.parentEmail || undefined,
          report,
        }),
      })
      sentRemote = true
    } catch {
      sentRemote = false
    }
  }

  return { savedLocally: true, sentRemote }
}
