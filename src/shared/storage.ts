// Folders Kettu keeps for the user, outside its own data folder: they survive uninstalling the
// app, and hold things the harnesses and agents own.

import { APP_HOME_FOLDER } from './app-identity'

export const KETTU_HOME_FOLDER = APP_HOME_FOLDER
export const AGENTS_FOLDER = 'agents'
export const HARNESSES_FOLDER = 'harnesses'
