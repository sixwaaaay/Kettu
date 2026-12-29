import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { ArrowUpRight01Icon } from '@hugeicons/core-free-icons'
import { useTranslation } from 'react-i18next'
import { Trans } from '@renderer/components/trans'
import type {
  HostPairingState,
  HostStatus,
  SshAddFailure,
  SshAddress,
  WslAddFailure,
} from '@shared/remote/hosts'
import { isShortPairingCode, parsePairingLink } from '@shared/remote/pairing'
import { Icon } from '@renderer/components/affect/app-shell'
import { Dialog, DialogClose } from '@renderer/components/ui/dialog'
import { TurnDots } from '@renderer/features/session/turn-dots'
import { useAccountStore } from '@renderer/stores/account'
import { useHostsStore } from '@renderer/stores/hosts'
import { openSettingsItem } from '@renderer/stores/view'
import { LinkButton, SetButton } from './controls'
import { PairCode } from './host-account'
import { Added } from './host-added'
import { SshListBody, SshManualBody } from './host-add-ssh'
import { closeRequest } from './pair-close'
import {
  DIALOG_MONO_FIELD,
  SettingsDialogBody,
  SettingsDialogContent,
  SettingsDialogFooter,
  SettingsDialogHeader,
} from './settings-dialog'
import { useSshAdding, type AddHostFailure } from './ssh-adding'

export type { AddHostFailure } from './ssh-adding'
type LinkFailure =
  Exclude<AddHostFailure, SshAddFailure | WslAddFailure> | 'code_not_found' | 'code_rate_limited'
export type AddHostStep =
  | { kind: 'paste'; invalid: boolean }
  | { kind: 'connecting' }
  | { kind: 'confirm'; code?: string }
  | { kind: 'failed'; reason: LinkFailure }
  | { kind: 'added'; host: HostStatus; updated?: boolean }

const isComposing = (event: KeyboardEvent<HTMLInputElement>): boolean =>
  event.nativeEvent.isComposing || event.keyCode === 229

/** Every opening owns its SSH attempts; dismissing it cancels unfinished pairings. */
export function AddHostDialog({
  open,
  onOpenChange,
  ssh,
  onAdded,
  finalFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  ssh?: SshAddress
  onAdded?: (host: HostStatus) => void
  finalFocus?: RefObject<HTMLElement | null>
}) {
  const [opened, setOpened] = useState(open)
  const [round, setRound] = useState(0)
  const pairing = useRef(false)
  if (open !== opened) {
    setOpened(open)
    if (open) setRound((n) => n + 1)
  }
  return (
    <Dialog
      protected
      surface="sign-in"
      open={open}
      onOpenChange={(next, details) => {
        if (!next && closeRequest(pairing.current, details.reason) === 'stay') return
        onOpenChange(next)
      }}
    >
      <SshHostFlow
        key={round}
        open={open}
        ssh={ssh}
        finalFocus={finalFocus}
        pairingRef={pairing}
        onDone={(host) => {
          onOpenChange(false)
          if (host) onAdded?.(host)
        }}
      />
    </Dialog>
  )
}

function SshHostFlow({
  open,
  ssh: address,
  finalFocus,
  pairingRef,
  onDone,
}: {
  open: boolean
  ssh?: SshAddress
  finalFocus?: RefObject<HTMLElement | null>
  pairingRef: RefObject<boolean>
  onDone: (host: HostStatus | null) => void
}) {
  const early = useRef(new Map<number, HostPairingState[]>())
  const ssh = useSshAdding({ active: open, prefill: address, early })
  const { take, abandon } = ssh
  useEffect(() => {
    if (!open) return
    const off = window.kettu.hosts.onPairing(({ pairId, pairing }) => {
      if (!take(pairId, pairing))
        early.current.set(pairId, [...(early.current.get(pairId) ?? []), pairing])
    })
    return () => {
      off()
      abandon()
    }
  }, [open, take, abandon])
  useEffect(() => {
    pairingRef.current = ssh.busy
  }, [ssh.busy, pairingRef])
  return (
    <SettingsDialogContent finalFocus={finalFocus} data-add-host-dialog="">
      {ssh.manual.kind === 'added' ? (
        <Added
          host={ssh.manual.host}
          onDone={() => onDone(ssh.manual.kind === 'added' ? ssh.manual.host : null)}
        />
      ) : ssh.view === 'manual' ? (
        <SshManualBody adding={ssh} />
      ) : (
        <SshListBody
          adding={ssh}
          onOpenHost={(id) => {
            const added = Object.values(ssh.runs).find(
              (run) => run.kind === 'added' && run.host.id === id,
            )
            const host =
              added?.kind === 'added'
                ? added.host
                : useHostsStore.getState().status?.hosts?.find((entry) => entry.id === id)
            onDone(host ?? null)
            if (!host) openSettingsItem('hosts', id)
          }}
        />
      )}
    </SettingsDialogContent>
  )
}

export function AddHostBody({
  step,
  draft,
  link,
  inputRef,
  onDraft,
  onSubmit,
  onRetry,
  onAgain,
  onDone,
  tabs,
  title,
  hint,
  submitLabel,
  targetName,
}: {
  step: AddHostStep
  draft: string
  link: string
  inputRef?: Ref<HTMLInputElement>
  onDraft: (text: string) => void
  onSubmit: (text: string) => void
  onRetry: () => void
  onAgain: () => void
  onDone: () => void
  /** The ways to reach a machine, over the body. */
  tabs?: ReactNode
  /** Custom dialog title when updating a specific host's relay rather than adding any host. */
  title?: string
  /** Custom hint paragraph above the link input. */
  hint?: ReactNode
  /** Custom primary button label for submitting a pasted link. */
  submitLabel?: string
  /** Target host name, used in mismatch error messages. */
  targetName?: string
}) {
  const { t } = useTranslation(['settings', 'common'])
  const accountStatus = useAccountStore((s) => s.status)
  const devicesUrl =
    accountStatus?.state === 'signed-in' ? `${accountStatus.manageUrl}devices/` : null
  const errorId = useId()
  if (step.kind === 'added') {
    return <Added host={step.host} updated={step.updated} title={title} onDone={onDone} />
  }
  const pasting = step.kind === 'paste'
  const invalid = pasting && step.invalid
  const failure = step.kind === 'failed' ? step.reason : null
  const problem = invalid ? 'invalid' : failure
  const onPaste = (event: ClipboardEvent<HTMLInputElement>): void => {
    const text = event.clipboardData.getData('text')
    if (!text) return
    event.preventDefault()
    onDraft(text.trim())
    onSubmit(text)
  }
  return (
    <>
      <SettingsDialogHeader title={title ?? t('hosts.add.title')} />
      <SettingsDialogBody>
        {tabs}
        <p className="kettu-sd__text">
          {hint ?? (
            <Trans
              t={t}
              i18nKey="hosts.add.hint"
              components={{
                code: <code className="k-code" />,
              }}
            />
          )}
        </p>
        <input
          ref={inputRef}
          value={pasting ? draft : link}
          readOnly={!pasting}
          autoFocus
          aria-label={t('hosts.add.label')}
          aria-invalid={invalid || undefined}
          aria-describedby={problem ? errorId : undefined}
          placeholder={t('hosts.add.placeholder')}
          spellCheck={false}
          autoComplete="off"
          className={DIALOG_MONO_FIELD}
          onChange={(event) => onDraft(event.target.value)}
          onPaste={pasting ? onPaste : undefined}
          onKeyDown={(event) => {
            if (!pasting || isComposing(event) || event.key !== 'Enter') return
            event.preventDefault()
            onSubmit(draft)
          }}
        />
        {problem && (
          <div id={errorId} role="alert" className="kettu-sd__stack">
            <p className="kettu-sd__error">
              {problem === 'unavailable'
                ? t('hosts.keyFailed')
                : t(`hosts.add.${problem}`, targetName ? { name: targetName } : undefined)}
            </p>
            {problem === 'device_limit' && devicesUrl && (
              <div>
                <LinkButton href={devicesUrl} icon={<Icon icon={ArrowUpRight01Icon} size={14} />}>
                  {t('account.devices.manage')}
                </LinkButton>
              </div>
            )}
          </div>
        )}
        {step.kind === 'confirm' && (
          <div className="kettu-sd__stack kettu-sd__compare">
            {step.code && <PairCode code={step.code} />}
            <div className="k-inset">
              <b>{t('hosts.add.confirmTitle')}</b>
              <div className="kettu-sd__hint">
                {t(step.code ? 'hosts.add.confirmBodyCode' : 'hosts.add.confirmBody')}
              </div>
            </div>
          </div>
        )}
      </SettingsDialogBody>
      <SettingsDialogFooter
        start={
          (step.kind === 'connecting' || step.kind === 'confirm') && (
            <span role="status" className="kettu-sd__status">
              <TurnDots phase="working" className="size-3" />
              {t(step.kind === 'connecting' ? 'hosts.add.connecting' : 'hosts.add.waiting')}
            </span>
          )
        }
      >
        {failure ? (
          <>
            <DialogClose render={<SetButton size="md" variant="ghost" />}>
              {t('common:actions.close')}
            </DialogClose>
            {failure === 'unreachable' ||
            failure === 'device_limit' ||
            failure === 'code_rate_limited' ? (
              <SetButton size="md" variant="primary" onClick={onRetry}>
                {t('hosts.add.retry')}
              </SetButton>
            ) : (
              <SetButton size="md" variant="primary" onClick={onAgain}>
                {t('hosts.add.newLink')}
              </SetButton>
            )}
          </>
        ) : (
          <>
            <DialogClose render={<SetButton size="md" variant="ghost" />}>
              {t('common:actions.cancel')}
            </DialogClose>
            {pasting && (
              <SetButton
                size="md"
                variant="primary"
                disabled={!parsePairingLink(draft.trim()) && !isShortPairingCode(draft.trim())}
                onClick={() => onSubmit(draft)}
              >
                {submitLabel ?? t('hosts.add.add')}
              </SetButton>
            )}
          </>
        )}
      </SettingsDialogFooter>
    </>
  )
}
