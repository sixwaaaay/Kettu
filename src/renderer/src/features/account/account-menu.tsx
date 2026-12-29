import { useTranslation } from 'react-i18next'
import {
  Book02Icon,
  KeyboardIcon,
  News01Icon,
  PieChartIcon,
  UserIcon,
} from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { DOCS_URL } from '@shared/product'
import { RELEASES_URL } from '@shared/updates'
import { Icon } from '@renderer/components/affect/app-shell'
import { ProfileMenu } from '@renderer/components/affect/profile-menu'
import { useOverlayPresence } from '@renderer/stores/overlays'
import { openUsage, showShortcuts } from '@renderer/stores/view'
import { useFormattedShortcut } from '@renderer/lib/shortcuts'
import { useAppInfo } from '@renderer/lib/use-app-info'
import { useThemeComponent } from '@renderer/features/theme-components/hooks'
import { useStarMenuItem } from '@renderer/features/github-star/use-star'
import { type Identity, systemName } from './model'
import { useMenuClose } from './menu-close'
import { ThemedAccountMenu, type AccountEntry } from './themed-account-menu'
import { useThisComputerName } from './use-account'

/** The local controller menu never offers an application account or subscription. */
export function AccountMenu({ close }: { identity: Identity; close: () => void }) {
  const { t } = useTranslation(['sidebar', 'usage'])
  const name = useThisComputerName()
  const info = useAppInfo()
  const themed = useThemeComponent('menu.account')
  const shortcut = useFormattedShortcut('showShortcuts')
  const star = useStarMenuItem()
  useOverlayPresence(true, { dismissible: true })
  useMenuClose(close)
  const line = info
    ? t('sidebar:account.selfHostedLine', { system: systemName(info.system) })
    : 'Mori'
  const picture = (
    <span className="kettu-account__avatar">
      <Icon icon={UserIcon} size={18} />
    </span>
  )
  const then = (run: () => void) => () => {
    close()
    run()
  }
  const items: AccountEntry[] = [
    {
      id: 'usage',
      label: t('usage:nav.usage'),
      icon: <MenuIcon icon={PieChartIcon} />,
      onSelect: then(openUsage),
    },
    {
      id: 'whats-new',
      label: t('sidebar:account.whatsNew'),
      note: info?.version,
      icon: <MenuIcon icon={News01Icon} />,
      onSelect: then(() => window.open(RELEASES_URL, '_blank', 'noreferrer')),
    },
    {
      id: 'shortcuts',
      label: t('sidebar:account.shortcuts'),
      shortcut,
      icon: <MenuIcon icon={KeyboardIcon} />,
      onSelect: then(() => showShortcuts(true)),
    },
    {
      id: 'docs',
      label: t('sidebar:account.docs'),
      note: '↗',
      icon: <MenuIcon icon={Book02Icon} />,
      onSelect: then(() => window.open(DOCS_URL, '_blank', 'noreferrer')),
    },
    star,
  ]
  const own = (
    <div role="presentation" className="kettu-account">
      <ProfileMenu
        className="kettu-account__card"
        name={name}
        email={line}
        avatar={picture}
        items={items}
        labels={{ menu: t('sidebar:account.menuLabel') }}
      />
    </div>
  )
  return themed ? (
    <ThemedAccountMenu
      of={themed}
      label={t('sidebar:account.menuLabel')}
      name={name}
      line={line}
      state="self-hosted"
      groups={[items]}
      picture={picture}
      profile={undefined}
      fallback={own}
    />
  ) : (
    own
  )
}

function MenuIcon({ icon }: { icon: IconSvgElement }) {
  return <Icon icon={icon} size={14} />
}
