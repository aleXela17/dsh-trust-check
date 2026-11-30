/**
 * dsh-trust-check browser half: one `settings.section` page that renders the
 * audit report fetched from the node half's route.
 */
import { createElement as h } from 'react'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import { TrustReport } from './TrustReport.tsx'
import { TrustLogo } from './TrustLogo.tsx'
import { createTrustStore } from './stores.ts'
import { installSettingsNavIcon } from './settings-nav-icon.ts'
import { UI_en, UI_ru, UI_zh, type TrustKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** Trust report copy. */
    trust: TrustKey
  }

  /**
   * dsh 0.2.2+ nav glyph seat. Declared until published slots types catch
   * up; runtime detection is still `slots.inject`.
   */
  interface SlotMap {
    'settings.section.icon': {
      kind: 'list'
      scope: 'root'
      owner: { size?: number }
    }
  }
}

/** Dictionary namespace owned by this plugin. */
const NS = 'trust'

/** Required services: the slot registry and report copy. */
export const inject = ['slots', 'locale']

type LocaleFace = {
  language?: string
  locale?: string
  t?: (ns: string, key: string) => string
  text?: (ns: string, key: string) => string
}

/**
 * Nav label that follows the live UI language.
 * @param ctx - client context with an optional locale service.
 */
function sectionLabel(ctx: ClientContext): string {
  const locale = ctx.get('locale') as LocaleFace | undefined
  const translated = locale?.t?.(NS, 'settings.nav') ?? locale?.text?.(NS, 'settings.nav')
  if (typeof translated === 'string' && translated !== '' && translated !== 'settings.nav') {
    return translated
  }
  const lang = locale?.language ?? locale?.locale ?? ''
  return lang.toLowerCase().startsWith('en') ? UI_en['settings.nav'] : UI_zh['settings.nav']
}

/**
 * Client plugin body: register dictionaries and the settings page.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  const handle = createTrustStore()
  const store = () => handle

  ctx.effect(() => ctx.locale.register(NS, { zh: UI_zh, en: UI_en }), 'dsh-trust-check: dictionaries')

  // Russian is registered through the string overload on purpose: `LocaleId` in
  // dsh-client-locale is a closed union (`LOCALE_IDS = ['zh', 'en']`), so the
  // typed overload above cannot take a third dictionary without a cast, while
  // `register(ns, locale, dict)` accepts any locale id as-is. Nothing changes in
  // the interface until the host lists 'ru' in LOCALE_IDS; the dictionary is
  // ready and parity-checked against UI_zh, so it lights up on that release
  // without another edit here.
  ctx.effect(() => ctx.locale.register(NS, 'ru', UI_ru), 'dsh-trust-check: ru dictionary')

  // The section's nav glyph. Before dsh 0.2.2 the shell picked icons from its
  // own ids and a registration had nothing to pass, so this package claimed
  // its row and swapped the gear for the trust mark. 0.2.2 wraps that gear and
  // offers `settings.section.icon` (same id as the section); registering the
  // mark there is the one glyph, and leaving the stand-in up paints a second
  // one beside it (#15). The slot is the detection, and it can arrive with the
  // settings shell after the stand-in is already in place.
  let stopNavStandIn: (() => void) | undefined
  let hostPaintsNavIcon = false
  ctx.slots.inject('settings.section.icon', () => {
    hostPaintsNavIcon = true
    stopNavStandIn?.()
    stopNavStandIn = undefined
    const off = ctx.slots.register({
      name: 'settings.section.icon',
      id: 'trust',
    }, (owner: { size?: number } = {}) => h(TrustLogo, { size: owner.size ?? 16 }))
    return typeof off === 'function' ? off as () => void : () => {}
  })
  if (!hostPaintsNavIcon) stopNavStandIn = installSettingsNavIcon(ctx, () => sectionLabel(ctx))

  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: 'trust',
    order: 80,
    locale: NS,
    label: () => sectionLabel(ctx),
    store,
  }, TrustReport))
}
