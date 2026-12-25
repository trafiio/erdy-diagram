import { createContext, useContext } from 'react'
import { translator, type Locale } from '@erdy/core/i18n'
import '../i18n'

const Context = createContext<Locale>('en')

/** The language of the diagram's own words; the host decides which. */
export const DiagramLocale = Context.Provider

export const useT = () => translator(useContext(Context))
