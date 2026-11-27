export const APP_NAME = 'Dino Zoo Tycoon'
export const APP_SLUG = 'dino-zoo-tycoon'
export const APP_VERSION = '1.1.0'

export interface AppSettings {
  soundEnabled: boolean
  sandboxUnlockAll: boolean
  parentWebhookUrl: string
  parentEmail: string
  parentPin: string
}

const env = import.meta.env ?? {}

export const APP_DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  sandboxUnlockAll: false,
  parentWebhookUrl: typeof env.VITE_PARENT_WEBHOOK_URL === 'string' ? env.VITE_PARENT_WEBHOOK_URL : '',
  parentEmail: typeof env.VITE_PARENT_EMAIL === 'string' ? env.VITE_PARENT_EMAIL : '',
  parentPin:
    typeof env.VITE_PARENT_PIN === 'string' && env.VITE_PARENT_PIN.trim().length > 0
      ? env.VITE_PARENT_PIN.trim()
      : '1234',
}
