import type { AppDefinition } from '../registry'
import { dignity } from './dignity'
import { guru } from './guru'
import { createJijiji, type JijijiDeps } from './jijiji'
import { netWorthApp } from './networth'
import { createSettingsApp, type SettingsDeps } from './settings'

export type AppDeps = JijijiDeps & SettingsDeps

/** Every app on the computer, in the order of its icons. */
export const createApps = (deps: AppDeps): AppDefinition[] => [createJijiji(deps), netWorthApp, createSettingsApp(deps), dignity, guru]
