import { quotePosix } from '../agent-host/quote'

/** The ID is shared across controllers; installations are also isolated across shared-home hosts. */
export function sshScopeScript(serverId?: string): string {
  return [
    ...(serverId === undefined ? [] : [`KETTU_SERVER_ID=${quotePosix(serverId)}`]),
    'if [ -z "${KETTU_SERVER_ID:-}" ] && [ -r /etc/kettu/server-id ]; then',
    '  KETTU_SERVER_ID=$(cat /etc/kettu/server-id)',
    'fi',
    'KETTU_SERVER_ID=${KETTU_SERVER_ID:-$(hostname)}',
    '[ "${#KETTU_SERVER_ID}" -le 128 ] || { echo "Kettu server ID is too long" >&2; exit 2; }',
    'case "$KETTU_SERVER_ID" in',
    '  ""|*[!a-zA-Z0-9_.-]*|[!a-zA-Z0-9]*) echo "Invalid Kettu server ID" >&2; exit 2 ;;',
    'esac',
    'if command -v sha256sum >/dev/null 2>&1; then',
    '  kettu_scope=$(printf %s "$KETTU_SERVER_ID" | sha256sum) || exit 1',
    'else',
    '  kettu_scope=$(printf %s "$KETTU_SERVER_ID" | shasum -a 256) || exit 1',
    'fi',
    'kettu_scope=$(printf %s "$kettu_scope" | cut -c1-24)',
    '[ "${#kettu_scope}" -eq 24 ] || { echo "Cannot hash the Kettu server ID" >&2; exit 1; }',
    'KETTU_INSTALL_ROOT="$HOME/.local/share/kettu/ssh/$kettu_scope"',
    'KETTU_DAEMON_DATA="$HOME/.local/share/kettu/servers/$kettu_scope"',
    'export KETTU_SERVER_ID KETTU_INSTALL_ROOT KETTU_DAEMON_DATA',
    '',
  ].join('\n')
}
