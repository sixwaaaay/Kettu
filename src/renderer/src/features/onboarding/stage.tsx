import { useTranslation } from 'react-i18next'
import {
  ArrowRight01Icon,
  ComputerTerminal01Icon,
  Folder01Icon,
  ServerStack02Icon,
} from '@hugeicons/core-free-icons'
import type { AgentStatus } from '@shared/agent-host'
import { Icon } from '@renderer/components/affect/app-shell'
import { AgentTile } from '@renderer/components/agents/agent-mark'
import { BrandIcon } from '@renderer/components/brand'

export function WelcomeStage() {
  const { t } = useTranslation('onboarding')
  return (
    <div className="kob-journey">
      <BrandIcon size={112} />
      <div className="kob-stage-cap">
        <b>{t('stage.workspace')}</b>
        <span>{t('stage.workspaceHint')}</span>
      </div>
      <div className="kob-path">
        <span>
          <Icon icon={ComputerTerminal01Icon} size={30} />
          {t('stage.controller')}
        </span>
        <Icon icon={ArrowRight01Icon} size={20} />
        <span>
          <Icon icon={ServerStack02Icon} size={30} />
          {t('stage.server')}
        </span>
      </div>
      <p className="kob-fine">
        <Icon icon={Folder01Icon} size={16} />
        {t('stage.projects')}
      </p>
    </div>
  )
}

export function NoAgentsStage() {
  const { t } = useTranslation('onboarding')
  return (
    <div className="kob-journey">
      <BrandIcon size={112} />
      <div className="kob-stage-cap">
        <b>{t('stage.noModels')}</b>
        <span>{t('stage.noModelsHint')}</span>
      </div>
      <div className="kob-stage-agents">
        {(['claude-code', 'codex', 'opencode', 'pi'] as const).map((agent) => (
          <AgentTile key={agent} agent={agent} size={36} />
        ))}
      </div>
    </div>
  )
}

export function AgentsStage({ agents }: { agents: AgentStatus[] }) {
  const { t } = useTranslation('onboarding')
  return (
    <div className="kob-journey">
      <BrandIcon size={112} />
      <div className="kob-stage-cap">
        <b>{t('stage.local')}</b>
        <span>{t('stage.localHint')}</span>
      </div>
      <div className="kob-stage-agents">
        {agents.slice(0, 4).map((agent) => (
          <AgentTile key={agent.id} agent={agent.id} size={36} />
        ))}
      </div>
    </div>
  )
}
