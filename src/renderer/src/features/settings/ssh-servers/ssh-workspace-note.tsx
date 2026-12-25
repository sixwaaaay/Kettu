import { useTranslation } from 'react-i18next'
import { AddHostButton } from '../hosts-section'
import { RowFrame, RowText } from '../rows'

export function SshWorkspaceNote() {
  const { t } = useTranslation('settings')
  return (
    <RowFrame
      id="connect-workspace"
      text={
        <RowText
          name={t('sshServers.workspace.title')}
          description={t('sshServers.workspace.description')}
        />
      }
    >
      <AddHostButton label={t('hosts.workspace.connect')} />
    </RowFrame>
  )
}
