import { Wifi01Icon } from '@hugeicons/core-free-icons'
import { useTranslation } from 'react-i18next'
import { useHostContext } from '@renderer/lib/host-features'
import { useHostScope } from '@renderer/stores/host-scope'
import { openSettingsItem } from '@renderer/stores/view'
import type { GroupDef, RowDef, SectionDef } from './model'
import { DevicePage } from './remote-device'
import {
  ActiveUserForwardsRow,
  InboxConfirmRow,
  InboxDirRow,
  InboxMinFreeRow,
  InboxRecentRow,
  LanForwardsToggleRow,
  PortDiscoveryRow,
  UserForwardsToggleRow,
} from './remote-data-section'
import { DeviceRow, HostNameField, NoDevices, RemoteSwitchRow } from './remote-section'
import { deviceLine } from './remote-text'

/** SSH supplies device admission and transport; relay and LAN configuration have no UI. */
export function useRemoteSection(): SectionDef {
  const { t } = useTranslation('settings')
  const onHost = useHostContext()
  const { useRemoteStore } = useHostScope()
  const status = useRemoteStore((s) => s.status)
  const state: GroupDef = { id: 'status', label: t('remote.switch'), unlabeled: true }
  const devices = status?.devices ?? []
  const online = status?.online ?? []
  const list: GroupDef = { id: 'devices', label: t('remote.devices.group') }
  const tunnels: GroupDef = { id: 'tunnels', label: t('remote.tunnels.group') }
  const inbox: GroupDef = { id: 'inbox', label: t('remote.inbox.group') }
  const rows: RowDef[] = [
    {
      id: 'remote',
      setting: 'remote.remote',
      group: state,
      layout: 'custom',
      render: () => <RemoteSwitchRow />,
    },
    {
      id: 'host-name',
      setting: 'remote.host-name',
      params: onHost,
      group: state,
      render: () => <HostNameField label={t('remote.hostName.name', onHost)} />,
    },
    ...devices.map((device): RowDef => ({
      id: device.id,
      setting: 'remote.devices',
      item: { name: device.name, description: deviceLine(t, device) },
      group: list,
      layout: 'custom',
      render: () => <DeviceRow device={device} online={online.includes(device.id)} />,
      open: () => openSettingsItem('remote', device.id),
    })),
    ...(devices.length === 0
      ? [
          {
            id: 'devices-empty',
            setting: 'remote.devices',
            group: list,
            layout: 'custom',
            render: () => <NoDevices />,
          } satisfies RowDef,
        ]
      : []),
    {
      id: 'user-forwards',
      setting: 'remote.user-forwards',
      group: tunnels,
      layout: 'custom',
      render: () => <UserForwardsToggleRow />,
    },
    {
      id: 'allow-lan-forwards',
      setting: 'remote.allow-lan-forwards',
      group: tunnels,
      layout: 'custom',
      render: () => <LanForwardsToggleRow />,
    },
    {
      id: 'user-forwards-active',
      setting: 'remote.user-forwards-active',
      group: tunnels,
      layout: 'custom',
      render: () => <ActiveUserForwardsRow />,
    },
    {
      id: 'user-forwards-discovery',
      setting: 'remote.user-forwards-discovery',
      group: tunnels,
      layout: 'custom',
      render: () => <PortDiscoveryRow />,
    },
    {
      id: 'inbox-dir',
      setting: 'remote.inbox-dir',
      group: inbox,
      layout: 'custom',
      render: () => <InboxDirRow />,
    },
    {
      id: 'inbox-confirm',
      setting: 'remote.inbox-confirm',
      group: inbox,
      layout: 'custom',
      render: () => <InboxConfirmRow />,
    },
    {
      id: 'inbox-min-free',
      setting: 'remote.inbox-min-free',
      group: inbox,
      layout: 'custom',
      render: () => <InboxMinFreeRow />,
    },
    {
      id: 'inbox-recent',
      setting: 'remote.inbox-recent',
      group: inbox,
      layout: 'custom',
      render: () => <InboxRecentRow />,
    },
  ]
  return {
    id: 'remote',
    title: t('sections.remote'),
    description: t('pages.remote', onHost),
    icon: Wifi01Icon,
    itemPage: (id) => <DevicePage id={id} />,
    rows,
  }
}
