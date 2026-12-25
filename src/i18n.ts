// Adds the diagram's words to the translator of @erdy/core.
import { addMessages } from '@erdy/core/i18n'
import en from './locales/en.json'
import vi from './locales/vi.json'
import zh from './locales/zh.json'

type DiagramMessages = Record<keyof typeof en, string>

declare module '@erdy/core/i18n' {
  interface ExtraMessages extends DiagramMessages {}
}

addMessages({ en, zh, vi })
