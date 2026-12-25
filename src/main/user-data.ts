import { join, resolve } from 'node:path'
import type { App } from 'electron'
import { APP_NAME } from '@shared/app-identity'

/** The folder beside the installed app's own that unpackaged runs use. */
export const DEV_DATA_FOLDER = `${APP_NAME} Dev`

export interface UserDataInput {
  isPackaged: boolean
  /** The value of Electron's `--user-data-dir` switch; empty when it has none. */
  switchValue: string
  /** `app.getPath('appData')`. */
  appData: string
  /** The value of `MORI_USER_DATA`, if set. */
  override: string | undefined
  /** Where a relative `override` is resolved from. */
  cwd: string
}

/**
 * The fork's data folder, or null when an explicit Electron switch supplies it. The
 * switch always wins, and a packaged build ignores the variable, so that nothing inherited from a
 * shell can move an installed app's data. A switch without a value, as in `--user-data-dir /tmp/x`
 * or `--user-data-dir=` from an unset variable, is ignored by Electron and so does not count.
 */
export function appUserDataPath(input: UserDataInput): string | null {
  if (input.switchValue.trim()) return null
  if (input.isPackaged) return join(input.appData, APP_NAME)
  const override = input.override?.trim()
  return override ? resolve(input.cwd, override) : join(input.appData, DEV_DATA_FOLDER)
}

/** Establishes the profile before Electron creates sessions or takes its single-instance lock. */
export function configureAppIdentity(app: App): {
  userDataSwitch: string
  appUserData: string | null
} {
  app.setName(APP_NAME)
  const userDataSwitch = app.commandLine.getSwitchValue('user-data-dir')
  const appUserData = appUserDataPath({
    isPackaged: app.isPackaged,
    switchValue: userDataSwitch,
    appData: app.getPath('appData'),
    override: process.env.MORI_USER_DATA,
    cwd: process.cwd(),
  })
  if (appUserData) {
    app.setPath('userData', appUserData)
    app.setPath('sessionData', appUserData)
  }
  return { userDataSwitch, appUserData }
}
