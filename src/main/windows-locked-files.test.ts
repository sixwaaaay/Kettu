import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import i18next from 'i18next'
import { describe, expect, it, vi } from 'vitest'
import { i18nOptions } from '@shared/locale'
import enMain from '@shared/locales/en/main.json'
import zhMain from '@shared/locales/zh-CN/main.json'
import {
  buildRestartManagerScript,
  collectWindowsUpdateTargetFiles,
  detectWindowsLockedFiles,
  displayLockedFilePath,
  filterExternalFileLocks,
  formatLockedFilesSummary,
  formatLockingProcessLabel,
  isPathInsideWindowsDir,
  parseRestartManagerOutput,
  resolveWindowsPowerShellPath,
  type LockedFilesMessages,
  type WindowsFileLock,
  type WindowsLockedFilesExecFile,
} from './windows-locked-files'

function makeMessages(locale: 'en' | 'zh-CN'): LockedFilesMessages {
  const instance = i18next.createInstance()
  void instance.init(
    i18nOptions(
      locale,
      {
        en: { main: enMain },
        'zh-CN': { main: zhMain },
      },
      'main',
    ),
  )
  const t = instance.getFixedT(locale, 'main')
  return {
    listSeparator: t('quit.listSeparator'),
    single: (params) => t('updater.windowsLockedFilesSingle', params),
    multiple: (params) => t('updater.windowsLockedFilesMultiple', params),
    item: (params) => t('updater.windowsLockedFilesItem', params),
    more: (params) => t('updater.windowsLockedFilesMore', params),
    detail: (params) => t('updater.windowsLockedFilesDetail', params),
  }
}

describe('isPathInsideWindowsDir & displayLockedFilePath', () => {
  it('matches nested Windows paths case-insensitively while respecting directory boundaries', () => {
    expect(
      isPathInsideWindowsDir('C:\\Program Files\\Mori\\Mori.exe', 'C:\\Program Files\\Mori'),
    ).toBe(true)
    expect(
      isPathInsideWindowsDir(
        'c:/program files/mori/resources/app.asar',
        'C:\\Program Files\\Mori\\',
      ),
    ).toBe(true)
    // Sibling folder sharing the same prefix must not match.
    expect(
      isPathInsideWindowsDir(
        'C:\\Program Files\\MoriHelper\\helper.exe',
        'C:\\Program Files\\Mori',
      ),
    ).toBe(false)
    expect(isPathInsideWindowsDir('C:\\Mori.exe', 'C:\\')).toBe(true)
    expect(isPathInsideWindowsDir('', 'C:\\Program Files\\Mori')).toBe(false)
  })

  it('displays relative paths inside installDir and preserves external paths', () => {
    expect(
      displayLockedFilePath('C:\\Program Files\\Mori\\Mori.exe', 'C:\\Program Files\\Mori'),
    ).toBe('Mori.exe')
    expect(
      displayLockedFilePath(
        'C:\\Program Files\\Mori\\resources\\app.asar',
        'C:\\Program Files\\Mori\\',
      ),
    ).toBe('resources\\app.asar')
    expect(displayLockedFilePath('D:\\Other\\file.dll', 'C:\\Program Files\\Mori')).toBe(
      'D:\\Other\\file.dll',
    )
  })
})

describe('formatLockingProcessLabel', () => {
  it('includes friendly app name, executable basename, and PID when they differ', () => {
    expect(
      formatLockingProcessLabel({
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: 'DeltaForce',
        serviceName: null,
        executablePath: 'D:\\Games\\DeltaForce\\DeltaForceClient-Win64-Shipping.exe',
      }),
    ).toBe('DeltaForce (DeltaForceClient-Win64-Shipping.exe, PID 27028)')
  })

  it('avoids repeating the executable name when appName matches it without .exe', () => {
    expect(
      formatLockingProcessLabel({
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: 'DeltaForceClient-Win64-Shipping',
        serviceName: null,
        executablePath: null,
      }),
    ).toBe('DeltaForceClient-Win64-Shipping.exe (PID 27028)')
  })

  it('falls back cleanly through executablePath, appName, serviceName, and PID-only', () => {
    expect(
      formatLockingProcessLabel({
        pid: 4120,
        processName: null,
        appName: null,
        serviceName: null,
        executablePath: 'C:\\Program Files\\AntiCheat\\ace.exe',
      }),
    ).toBe('ace.exe (PID 4120)')
    expect(
      formatLockingProcessLabel({
        pid: 4120,
        processName: null,
        appName: 'Security Scanner',
        serviceName: null,
        executablePath: null,
      }),
    ).toBe('Security Scanner (PID 4120)')
    expect(
      formatLockingProcessLabel({
        pid: 4120,
        processName: null,
        appName: null,
        serviceName: 'ACE-BASE',
        executablePath: null,
      }),
    ).toBe('ACE-BASE (PID 4120)')
    expect(
      formatLockingProcessLabel({
        pid: 4120,
        processName: null,
        appName: null,
        serviceName: null,
        executablePath: null,
      }),
    ).toBe('PID 4120')
  })
})

describe('parseRestartManagerOutput & filterExternalFileLocks', () => {
  it('parses clean JSON, BOM-prefixed JSON, and warning-wrapped JSON while ignoring invalid items', () => {
    const wrapped = [
      'WARNING: Some non-fatal PowerShell diagnostic',
      '\uFEFF[{"file":"C:\\\\Program Files\\\\Mori\\\\Mori.exe","pid":27028,"processName":"DeltaForceClient-Win64-Shipping.exe","appName":"DeltaForce","serviceName":null,"executablePath":"D:\\\\WeGameApps\\\\DeltaForceClient-Win64-Shipping.exe"},{"file":"","pid":1},{"file":"x","pid":-2}]',
    ].join('\r\n')

    expect(parseRestartManagerOutput(wrapped)).toEqual([
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: 'DeltaForce',
        serviceName: null,
        executablePath: 'D:\\WeGameApps\\DeltaForceClient-Win64-Shipping.exe',
      },
    ])
    expect(parseRestartManagerOutput('')).toEqual([])
    expect(parseRestartManagerOutput('not json at all')).toEqual([])
    expect(parseRestartManagerOutput('{"not":"an array"}')).toEqual([])
  })

  it('filters out Mori own PIDs and in-directory processes, keeps protected external processes, deduplicates handles, and prioritizes Mori.exe', () => {
    const installDir = 'C:\\Program Files\\Mori'
    const raw: WindowsFileLock[] = [
      // Mori main & utility processes (excluded by PID and by installDir).
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 1001,
        processName: 'Mori.exe',
        appName: 'Mori',
        serviceName: null,
        executablePath: 'C:\\Program Files\\Mori\\Mori.exe',
      },
      {
        file: 'C:\\Program Files\\Mori\\resources\\app.asar',
        pid: 1002,
        processName: 'Mori.exe',
        appName: 'Mori',
        serviceName: null,
        executablePath: 'c:/program files/mori/Mori.exe',
      },
      // Duplicate handles from third-party game client on Mori.exe.
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: null,
        serviceName: null,
        executablePath: null,
      },
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 27028,
        processName: null,
        appName: 'DeltaForce',
        serviceName: null,
        executablePath: 'D:\\Games\\DeltaForceClient-Win64-Shipping.exe',
      },
      // Protected anti-cheat process whose executablePath is unreadable (null) on resources\app.asar.
      {
        file: 'C:\\Program Files\\Mori\\resources\\app.asar',
        pid: 9012,
        processName: 'SGuard64.exe',
        appName: null,
        serviceName: 'AntiCheatExpert Service',
        executablePath: null,
      },
      // Sibling folder prefix must NOT be mistaken for Mori's installDir.
      {
        file: 'C:\\Program Files\\Mori\\ffmpeg.dll',
        pid: 5500,
        processName: 'helper.exe',
        appName: null,
        serviceName: null,
        executablePath: 'C:\\Program Files\\MoriHelper\\helper.exe',
      },
    ]

    const filtered = filterExternalFileLocks(raw, {
      installDir,
      excludePids: [1001],
    })

    expect(filtered).toEqual([
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: 'DeltaForce',
        serviceName: null,
        executablePath: 'D:\\Games\\DeltaForceClient-Win64-Shipping.exe',
      },
      {
        file: 'C:\\Program Files\\Mori\\resources\\app.asar',
        pid: 9012,
        processName: 'SGuard64.exe',
        appName: null,
        serviceName: 'AntiCheatExpert Service',
        executablePath: null,
      },
      {
        file: 'C:\\Program Files\\Mori\\ffmpeg.dll',
        pid: 5500,
        processName: 'helper.exe',
        appName: null,
        serviceName: null,
        executablePath: 'C:\\Program Files\\MoriHelper\\helper.exe',
      },
    ])
  })
})

describe('collectWindowsUpdateTargetFiles', () => {
  it('prioritizes Mori.exe and resources/app.asar and collects binary files only', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mori-win-locks-'))
    try {
      await mkdir(join(dir, 'resources', 'app.asar.unpacked', 'node_modules', 'node-pty'), {
        recursive: true,
      })
      await mkdir(join(dir, 'resources', 'cua-driver'), { recursive: true })
      await writeFile(join(dir, 'Mori.exe'), 'exe')
      await writeFile(join(dir, 'ffmpeg.dll'), 'dll')
      await writeFile(join(dir, 'LICENSE.txt'), 'text')
      await writeFile(join(dir, 'resources', 'app.asar'), 'asar')
      await writeFile(join(dir, 'resources', 'elevate.exe'), 'elevate')
      await writeFile(join(dir, 'resources', 'cua-driver', 'cua-driver.exe'), 'cua')
      await writeFile(
        join(dir, 'resources', 'app.asar.unpacked', 'node_modules', 'node-pty', 'pty.node'),
        'node',
      )
      await writeFile(
        join(dir, 'resources', 'app.asar.unpacked', 'node_modules', 'node-pty', 'readme.md'),
        'md',
      )

      const files = await collectWindowsUpdateTargetFiles(dir, join(dir, 'Mori.exe'))
      expect(files[0]).toBe(join(dir, 'Mori.exe'))
      expect(files[1]).toBe(join(dir, 'resources', 'app.asar'))
      expect(files).toContain(join(dir, 'ffmpeg.dll'))
      expect(files).toContain(join(dir, 'resources', 'elevate.exe'))
      expect(files).toContain(join(dir, 'resources', 'cua-driver', 'cua-driver.exe'))
      expect(files).toContain(
        join(dir, 'resources', 'app.asar.unpacked', 'node_modules', 'node-pty', 'pty.node'),
      )
      expect(files).not.toContain(join(dir, 'LICENSE.txt'))
      expect(files).not.toContain(
        join(dir, 'resources', 'app.asar.unpacked', 'node_modules', 'node-pty', 'readme.md'),
      )
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('detectWindowsLockedFiles', () => {
  it('short-circuits on non-Windows platforms without spawning PowerShell', async () => {
    const execFile = vi.fn<WindowsLockedFilesExecFile>()
    const result = await detectWindowsLockedFiles({
      installDir: '/Applications/Mori.app',
      platform: 'darwin',
      execFile,
    })
    expect(result).toEqual({ locks: [], checkedFiles: [] })
    expect(execFile).not.toHaveBeenCalled()
  })

  it('invokes PowerShell Restart Manager probe with env vars and filters out Mori processes', async () => {
    const calls: { file: string; args: readonly string[]; env: NodeJS.ProcessEnv | undefined }[] =
      []
    const execFile: WindowsLockedFilesExecFile = async (file, args, options) => {
      calls.push({ file, args, env: options.env })
      return {
        stdout: JSON.stringify([
          {
            file: 'C:\\Program Files\\Mori\\Mori.exe',
            pid: 4242,
            processName: 'Mori.exe',
            appName: 'Mori',
            serviceName: null,
            executablePath: 'C:\\Program Files\\Mori\\Mori.exe',
          },
          {
            file: 'C:\\Program Files\\Mori\\Mori.exe',
            pid: 27028,
            processName: 'DeltaForceClient-Win64-Shipping.exe',
            appName: 'DeltaForce',
            serviceName: null,
            executablePath: 'D:\\WeGameApps\\DeltaForceClient-Win64-Shipping.exe',
          },
        ]),
        stderr: '',
      }
    }

    const result = await detectWindowsLockedFiles({
      installDir: 'C:\\Program Files\\Mori',
      execPath: 'C:\\Program Files\\Mori\\Mori.exe',
      excludePids: [4242, 4243],
      platform: 'win32',
      env: { SystemRoot: 'C:\\Windows' },
      collectFiles: async () => [
        'C:\\Program Files\\Mori\\Mori.exe',
        'C:\\Program Files\\Mori\\resources\\app.asar',
      ],
      execFile,
    })

    expect(calls).toHaveLength(1)
    expect(calls[0]!.file).toBe('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe')
    expect(calls[0]!.args.slice(0, 4)).toEqual([
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-EncodedCommand',
    ])
    expect(calls[0]!.env?.KETTU_RM_INSTALL_DIR).toBe('C:\\Program Files\\Mori')
    expect(calls[0]!.env?.KETTU_RM_EXCLUDE_PIDS).toBe('4242,4243')
    expect(calls[0]!.env?.KETTU_RM_FILES).toBe(
      'C:\\Program Files\\Mori\\Mori.exe\nC:\\Program Files\\Mori\\resources\\app.asar',
    )
    expect(result.probeError).toBeUndefined()
    expect(result.locks).toEqual([
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: 'DeltaForce',
        serviceName: null,
        executablePath: 'D:\\WeGameApps\\DeltaForceClient-Win64-Shipping.exe',
      },
    ])
  })

  it('fails open with probeError when PowerShell fails or times out', async () => {
    const execFile: WindowsLockedFilesExecFile = async () => {
      throw new Error('Add-Type is disallowed in ConstrainedLanguage mode')
    }
    const result = await detectWindowsLockedFiles({
      installDir: 'C:\\Program Files\\Mori',
      platform: 'win32',
      collectFiles: async () => ['C:\\Program Files\\Mori\\Mori.exe'],
      execFile,
    })

    expect(result.locks).toEqual([])
    expect(result.checkedFiles).toEqual(['C:\\Program Files\\Mori\\Mori.exe'])
    expect(result.probeError).toContain('ConstrainedLanguage')
  })

  it('resolves PowerShell path from SystemRoot/windir and embeds C# 5.0 Restart Manager P/Invoke', () => {
    expect(resolveWindowsPowerShellPath({ windir: 'D:\\Win' })).toBe(
      'D:\\Win\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',
    )
    expect(resolveWindowsPowerShellPath({})).toBe('powershell.exe')

    const script = buildRestartManagerScript()
    expect(script).toContain('rstrtmgr.dll')
    expect(script).toContain('RmStartSession')
    expect(script).toContain('RmRegisterResources')
    expect(script).toContain('RmGetList')
    expect(script).toContain('RmEndSession')
    expect(script).toContain('QueryFullProcessImageNameW')
    expect(script).toContain('Process.GetProcessById')
    // Keep C# strictly compatible with Windows PowerShell 5.1 (.NET Framework C# 5.0 compiler).
    expect(script).not.toContain('out var ')
  })
})

describe('formatLockedFilesSummary', () => {
  const enMessages = makeMessages('en')
  const zhMessages = makeMessages('zh-CN')

  it('formats a single locked file clearly in both English and Simplified Chinese', () => {
    const locks: WindowsFileLock[] = [
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: 'DeltaForce',
        serviceName: null,
        executablePath: 'D:\\Games\\DeltaForceClient-Win64-Shipping.exe',
      },
    ]

    const en = formatLockedFilesSummary(locks, 'C:\\Program Files\\Mori', enMessages)
    expect(en.summary).toBe(
      'Cannot update Mori because Mori.exe is in use by DeltaForce (DeltaForceClient-Win64-Shipping.exe, PID 27028). Close it and try again.',
    )
    expect(en.detail).toContain(
      'C:\\Program Files\\Mori\\Mori.exe — DeltaForce (DeltaForceClient-Win64-Shipping.exe, PID 27028)',
    )

    const zh = formatLockedFilesSummary(locks, 'C:\\Program Files\\Mori', zhMessages)
    expect(zh.summary).toBe(
      '无法更新 Mori，文件 Mori.exe 正被 DeltaForce (DeltaForceClient-Win64-Shipping.exe, PID 27028) 占用。请关闭该进程后重试。',
    )
    expect(zh.detail).toContain('被占用的文件：')
    expect(zh.detail).toContain('C:\\Program Files\\Mori\\Mori.exe')
  })

  it('formats multiple locked files and truncates overflow beyond five files', () => {
    const locks: WindowsFileLock[] = [
      {
        file: 'C:\\Program Files\\Mori\\Mori.exe',
        pid: 27028,
        processName: 'DeltaForceClient-Win64-Shipping.exe',
        appName: null,
        serviceName: null,
        executablePath: null,
      },
      {
        file: 'C:\\Program Files\\Mori\\resources\\app.asar',
        pid: 9012,
        processName: 'antivirus.exe',
        appName: null,
        serviceName: null,
        executablePath: null,
      },
      ...Array.from({ length: 5 }, (_, idx) => ({
        file: `C:\\Program Files\\Mori\\mod${idx}.dll`,
        pid: 5000 + idx,
        processName: `tool${idx}.exe`,
        appName: null,
        serviceName: null,
        executablePath: null,
      })),
    ]

    const en = formatLockedFilesSummary(locks, 'C:\\Program Files\\Mori', enMessages)
    expect(en.summary).toContain('Mori.exe (DeltaForceClient-Win64-Shipping.exe (PID 27028))')
    expect(en.summary).toContain('resources\\app.asar (antivirus.exe (PID 9012))')
    expect(en.summary).toContain('… and 2 more')
    expect(en.detail).toContain('… and 2 more')

    const zh = formatLockedFilesSummary(locks, 'C:\\Program Files\\Mori', zhMessages)
    expect(zh.summary).toContain('……另有 2 项')
    expect(zh.detail).toContain('……另有 2 项')
  })

  it('returns empty strings when given no locks', () => {
    expect(formatLockedFilesSummary([], 'C:\\Program Files\\Mori', enMessages)).toEqual({
      summary: '',
      detail: '',
    })
  })
})
