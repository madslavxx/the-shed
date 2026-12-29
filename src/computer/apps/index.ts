import type { AppDefinition } from '../registry'
import { createJijiji, type JijijiDeps } from './jijiji'

export type AppDeps = JijijiDeps

/** Every app on the computer, in the order of its icons. */
export const createApps = (deps: AppDeps): AppDefinition[] => [createJijiji(deps)]
