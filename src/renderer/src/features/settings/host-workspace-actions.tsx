import { useTranslation } from 'react-i18next'
import { hostDisplayName, type HostStatus } from '@shared/remote/hosts'
import { newSessionNoProject } from '@renderer/app/actions'
import { useOpenProject } from '@renderer/features/sidebar/use-open-project'
import { SetButton } from './controls'
import { openHostSettingsItem } from './host-sections'
import { GroupLabel, RowFrame, RowGroup, RowText } from './rows'

/** Keep project creation on the connected host's existing folder-browser path. */
export function HostWorkspaceActions({ host }: { host: HostStatus }) {
  const { t } = useTranslation('settings')
  const { open, dialog } = useOpenProject(host.id)
  const online = host.connection.state === 'online'
  const name = hostDisplayName(host)
  return (
    <>
      <section className="k-group" aria-label={t('hosts.workspace.title')} data-host-workspace="">
        <GroupLabel group={{ id: 'workspace', label: t('hosts.workspace.title') }} />
        <RowGroup>
          <RowFrame
            text={
              <RowText
                name={t('sections.agents')}
                description={t('pages.agents_web', { host: name })}
              />
            }
          >
            <SetButton
              variant="secondary"
              disabled={!online}
              data-host-agent-settings=""
              onClick={() => openHostSettingsItem(host.id, 'agents', null)}
            >
              {t('hosts.page.settings.open', { name })}
            </SetButton>
          </RowFrame>
          <RowFrame
            text={
              <RowText
                name={t('hosts.workspace.projectTitle')}
                description={t(
                  online ? 'hosts.workspace.projectDescription' : 'hosts.workspace.offline',
                  { name },
                )}
              />
            }
          >
            <SetButton variant="primary" disabled={!online} onClick={open}>
              {t('hosts.workspace.openProject')}
            </SetButton>
          </RowFrame>
          <RowFrame
            text={
              <RowText
                name={t('hosts.workspace.sessionTitle')}
                description={t('hosts.workspace.sessionDescription', { name })}
              />
            }
          >
            <SetButton
              variant="secondary"
              disabled={!online}
              onClick={() => newSessionNoProject(host.id)}
            >
              {t('hosts.workspace.newSession')}
            </SetButton>
          </RowFrame>
        </RowGroup>
      </section>
      {dialog}
    </>
  )
}
