// First-run setup uses the controller's SSH connections or its local coding agents.

import './onboarding.css'
import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { useShallow } from 'zustand/react/shallow'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import {
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  ComputerTerminal01Icon,
  Folder01Icon,
  RefreshIcon,
  SecurityCheckIcon,
  ServerStack02Icon,
} from '@hugeicons/core-free-icons'
import type { AgentStatus } from '@shared/agent-host'
import type { HostStatus } from '@shared/remote/hosts'
import type { OnboardingStep } from '@shared/settings'
import { Icon } from '@renderer/components/affect/app-shell'
import { AgentTile } from '@renderer/components/agents/agent-mark'
import { BrandIcon } from '@renderer/components/brand'
import { lazySoon } from '@renderer/components/lazy-part'
import { PartBoundary } from '@renderer/components/part-boundary'
import { Button } from '@renderer/components/ui/button'
import { RingSpinner } from '@renderer/components/ui/spinner'
import { toast } from '@renderer/components/ui/toast'
import { AgentGuide } from '@renderer/features/session/new-session/agent-guide'
import { useGuideStatuses } from '@renderer/features/session/new-session/guide-statuses'
import { agentLine } from '@renderer/features/session/new-session/picker'
import { startAgain } from '@renderer/features/session/new-session/start-again'
import { agentNeed } from '@renderer/features/session/new-session/start-options'
import { Language } from '@renderer/features/settings/general-controls'
import { openComputerSettings } from '@renderer/features/settings/host-sections'
import { useLimitView } from '@renderer/hooks/use-limit-view'
import { errorMessage } from '@renderer/lib/host'
import { hasCaptionButtons } from '@renderer/lib/platform'
import { resolveAgentSourceStatus } from '@shared/agent-availability'
import { OnboardingMigrationStrip } from '@renderer/features/migration/onboarding-migration-strip'
import { useHostModelProviders } from '@renderer/stores/agent-providers'
import { useAgentsStore } from '@renderer/stores/agents'
import { prefersReducedMotion, useSettingsStore } from '@renderer/stores/settings'
import {
  loadOnboardingAgents,
  resolveOnboardingAgentsStep,
  selectOnboardingAgents,
} from './agents-step'
import { AgentsStage, WelcomeStage, NoAgentsStage } from './stage'

const AddHostDialog = lazySoon(() =>
  import('@renderer/features/settings/host-add').then((module) => ({
    default: module.AddHostDialog,
  })),
)

type Workspace = 'remote' | 'local'
type Step = Exclude<OnboardingStep, 'sign-in'>
const SLOW = 0.3
const LEAVE_DELAY = 0.14
const EASE = [0.165, 0.84, 0.44, 1] as const
const RISE = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, ease: EASE },
}

export default function Onboarding() {
  const { t } = useTranslation('onboarding')
  const saved = useSettingsStore((s) => s.settings.onboarding.step)
  // Previous previews could leave onboarding on the removed upstream account page.
  const [step, setStep] = useState<Step>(saved === 'sign-in' ? 'choose' : saved)
  const [workspace, setWorkspace] = useState<Workspace>('remote')
  const [connecting, setConnecting] = useState<boolean | null>(null)
  const present = useIsPresent()
  const update = useSettingsStore((s) => s.update)
  const save = (patch: Parameters<typeof update>[0]) =>
    update(patch).catch((error: unknown) => {
      toast(errorMessage(error), undefined, { tone: 'warning' })
      throw error
    })
  const go = (next: Step) => {
    setStep(next)
    void save({ onboarding: { step: next } }).catch(() => {})
  }
  const finish = () => save({ onboarding: { done: true }, cloud: { enabled: false } })
  const added = async (host: HostStatus) => {
    await finish()
    openComputerSettings(host.id)
  }

  return (
    <motion.div
      data-kettu-region="onboarding"
      className="kob app-region-drag"
      data-band={hasCaptionButtons ? '' : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={t('label')}
      data-leaving={present ? undefined : ''}
      exit={{ opacity: 0 }}
      transition={{ duration: SLOW, ease: EASE, delay: prefersReducedMotion() ? 0 : LEAVE_DELAY }}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={step}
          className="kob-step"
          data-onboarding-step={step}
          {...RISE}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
        >
          {step === 'welcome' && <Welcome onStart={() => go('choose')} />}
          {step === 'choose' && (
            <Choose
              workspace={workspace}
              onChoose={setWorkspace}
              onBack={() => go('welcome')}
              onContinue={() => (workspace === 'remote' ? setConnecting(true) : go('agents'))}
            />
          )}
          {step === 'agents' && (
            <Agents
              at={3}
              count={3}
              onBack={() => go('choose')}
              onFinish={() => void finish().catch(() => {})}
            />
          )}
        </motion.div>
      </AnimatePresence>
      {connecting !== null && (
        <PartBoundary>
          <AddHostDialog
            open={connecting}
            onOpenChange={setConnecting}
            onAdded={(host) => void added(host).catch(() => {})}
          />
        </PartBoundary>
      )}
    </motion.div>
  )
}

function Steps({ at, count }: { at: number; count: number }) {
  const { t } = useTranslation('onboarding')
  return (
    <div className="kob-steps" aria-label={t('steps', { at, count })}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} data-state={i + 1 < at ? 'done' : i + 1 === at ? 'on' : undefined} />
      ))}
      <span aria-hidden>{t('steps', { at, count })}</span>
    </div>
  )
}

function Split({
  head,
  children,
  foot,
  stage,
}: {
  head?: ReactNode
  children: ReactNode
  foot: ReactNode
  stage: ReactNode
}) {
  return (
    <div className="kob-split">
      <aside className="kob-stage" aria-hidden>
        {stage}
      </aside>
      <section className="kob-left">
        <div className="kob-head">{head}</div>
        <div className="kob-body">
          <div className="kob-body__in">{children}</div>
        </div>
        <footer className="kob-foot">{foot}</footer>
      </section>
    </div>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation('onboarding')
  return (
    <Button variant="ghost" onClick={onClick}>
      <Icon icon={ArrowLeft01Icon} size={14} />
      {t('back')}
    </Button>
  )
}

function Welcome({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation('onboarding')
  return (
    <Split
      stage={<WelcomeStage />}
      foot={
        <div className="kob-lang" aria-label={t('welcome.language')}>
          <Language />
        </div>
      }
    >
      <BrandIcon size={48} className="kob-mark" />
      <h1 className="kob-title">{t('welcome.title')}</h1>
      <p className="kob-lead">{t('welcome.lead')}</p>
      <div className="kob-cta">
        <Button size="lg" autoFocus onClick={onStart} data-testid="onboarding-start">
          {t('welcome.start')}
          <Icon icon={ArrowRight01Icon} size={14} />
        </Button>
      </div>
      <p className="kob-fine">
        <Icon icon={SecurityCheckIcon} size={13} />
        {t('welcome.fine')}
      </p>
      <OnboardingMigrationStrip />
    </Split>
  )
}

function Choose({
  workspace,
  onChoose,
  onBack,
  onContinue,
}: {
  workspace: Workspace
  onChoose: (workspace: Workspace) => void
  onBack: () => void
  onContinue: () => void
}) {
  const { t } = useTranslation('onboarding')
  return (
    <Split
      head={<Steps at={2} count={3} />}
      stage={<WelcomeStage />}
      foot={
        <>
          <BackButton onClick={onBack} />
          <span className="grow" />
          <Button size="lg" onClick={onContinue} data-testid="onboarding-continue">
            {t(workspace === 'remote' ? 'choose.connect' : 'continue')}
            <Icon icon={ArrowRight01Icon} size={14} />
          </Button>
        </>
      }
    >
      <h1 className="kob-title">{t('choose.title')}</h1>
      <p className="kob-lead">{t('choose.lead')}</p>
      <RadioGroup
        className="kob-opts"
        value={workspace}
        onValueChange={(next) => onChoose(next as Workspace)}
        aria-label={t('choose.title')}
      >
        {(['remote', 'local'] as const).map((kind) => (
          <Radio.Root
            key={kind}
            value={kind}
            render={<div />}
            className="kob-opt"
            data-testid={`onboarding-choice-${kind}`}
          >
            <span className="kob-opt__head">
              <Icon
                icon={kind === 'remote' ? ServerStack02Icon : ComputerTerminal01Icon}
                size={24}
              />
              <span>
                <b>{t(`choose.${kind}.name`)}</b>
                <small>{t(`choose.${kind}.description`)}</small>
              </span>
            </span>
            <span className="kob-opt__note">
              <Icon icon={Folder01Icon} size={14} />
              {t(`choose.${kind}.note`)}
            </span>
          </Radio.Root>
        ))}
      </RadioGroup>
      <p className="kob-fine">{t('choose.accountFree')}</p>
    </Split>
  )
}

function Agents({
  at,
  count,
  onBack,
  onFinish,
}: {
  at: number
  count: number
  onBack: () => void
  onFinish: () => void
}) {
  const { t } = useTranslation('onboarding')
  const present = useIsPresent()
  const { loaded, loadStatus, loadError } = useAgentsStore(
    useShallow((s) => ({
      loaded: s.loaded,
      loadStatus: s.loadStatus,
      loadError: s.loadError,
    })),
  )
  const visibleAgents = useAgentsStore(useShallow(selectOnboardingAgents))
  const { phase, agents, started, error, canStart } = resolveOnboardingAgentsStep(
    loaded,
    loadStatus,
    loadError,
    visibleAgents,
  )
  const guide = useGuideStatuses()

  useEffect(() => {
    if (!present) return
    void loadOnboardingAgents(useAgentsStore)
  }, [present])

  const retry = () => {
    void loadOnboardingAgents(useAgentsStore)
  }

  const failed = agents.filter((agent) => agent.state === 'failed')
  const only = agents.length === 1 ? agents[0] : null
  const title =
    phase === 'empty'
      ? t('agents.noneTitle')
      : phase === 'failed'
        ? t('agents.failedTitle')
        : phase === 'unstarted'
          ? t(only ? 'agents.unstartedTitle' : 'agents.unstartedTitleAll', { agent: only?.name })
          : t(started ? 'agents.title' : 'agents.foundTitle')
  const lead =
    phase === 'empty'
      ? t('agents.noneLead')
      : phase === 'failed'
        ? t('agents.failedLead')
        : phase === 'unstarted'
          ? t(only ? 'agents.unstartedLead' : 'agents.unstartedLeadAll')
          : t('agents.lead')

  return (
    <Split
      head={<Steps at={at} count={count} />}
      stage={phase === 'empty' ? <NoAgentsStage /> : <AgentsStage agents={agents} />}
      foot={
        <>
          <BackButton onClick={onBack} />
          <span className="grow" />
          <Button variant="outline" size="lg" onClick={onFinish} data-testid="onboarding-skip">
            {t('agents.skip')}
          </Button>
          <Button size="lg" disabled={!canStart} onClick={onFinish} data-testid="onboarding-finish">
            {t('agents.start')}
            <Icon icon={ArrowRight01Icon} size={14} />
          </Button>
        </>
      }
    >
      <h1 className="kob-title">{title}</h1>
      <p className="kob-lead">{lead}</p>
      {phase === 'loading' ? (
        <p className="kob-fine" role="status">
          <RingSpinner />
          {t('agents.loading')}
        </p>
      ) : phase === 'failed' ? (
        <>
          <div className="kob-notice" role="alert">
            <Icon icon={Alert02Icon} size={16} />
            <span>
              <b>{t('agents.failed')}</b>
              <p>{error ?? t('agents.failedHint')}</p>
            </span>
          </div>
          <div className="kob-cta">
            <Button size="lg" onClick={retry}>
              <Icon icon={RefreshIcon} size={14} />
              {t('agents.retry')}
            </Button>
          </div>
        </>
      ) : phase === 'empty' ? (
        <div className="kob-guide">{guide && <AgentGuide statuses={guide} bare />}</div>
      ) : (
        <>
          <ul className="kob-panel kob-agents">
            {agents.map((status) => (
              <AgentRow key={status.id} status={status} />
            ))}
          </ul>
          {phase === 'unstarted' ? (
            <>
              <div className="kob-notice" role="alert">
                <Icon icon={Alert02Icon} size={16} />
                <span>
                  {failed.map((status) => (
                    <p key={status.id} className="line-clamp-4" title={status.detail ?? undefined}>
                      {!only && <b>{status.name}</b>}
                      {status.detail ?? t('agents.unstartedHint')}
                    </p>
                  ))}
                </span>
              </div>
              <div className="kob-cta">
                <Button
                  size="lg"
                  onClick={() =>
                    void startAgain(
                      null,
                      failed.map((agent) => agent.id),
                    )
                  }
                >
                  <Icon icon={RefreshIcon} size={14} />
                  {t('agents.retry')}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="kob-fine">
                <Icon icon={CheckmarkCircle02Icon} size={13} />
                {t('agents.note')}
              </p>
            </>
          )}
        </>
      )}
    </Split>
  )
}

function AgentRow({ status }: { status: AgentStatus }) {
  const { t } = useTranslation('onboarding')
  const localProviders = useHostModelProviders(null)
  const need = agentNeed(status)
  const ready =
    (need === null || need === 'sign-in') &&
    resolveAgentSourceStatus(status, localProviders) === 'ready'
  const view = useLimitView()
  const line = agentLine(status, undefined, undefined, view, localProviders)
  return (
    <li className="kob-agent">
      <span className="kob-agent__tile">
        <AgentTile agent={status.id} size={20} />
      </span>
      <span className="kob-agent__name">
        <b>{status.name}</b>
        {line && <small>{line.text}</small>}
      </span>
      {ready && (
        <span className="kob-agent__ready">
          <Icon icon={CheckmarkCircle02Icon} size={14} />
          {t('agents.ready')}
        </span>
      )}
    </li>
  )
}
