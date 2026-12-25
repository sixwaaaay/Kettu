import { quotePosix } from '../agent-host/quote'

/** The ID is shared across controllers; installations are also isolated across shared-home hosts. */
export function sshScopeScript(serverId?: string): string {
  return [
    ...(serverId === undefined ? [] : [`MORI_SERVER_ID=${quotePosix(serverId)}`]),
    'if [ -z "${MORI_SERVER_ID:-}" ] && [ -r /etc/mori/server-id ]; then',
    '  MORI_SERVER_ID=$(cat /etc/mori/server-id)',
    'fi',
    'MORI_SERVER_ID=${MORI_SERVER_ID:-$(hostname)}',
    '[ "${#MORI_SERVER_ID}" -le 128 ] || { echo "Mori server ID is too long" >&2; exit 2; }',
    'case "$MORI_SERVER_ID" in',
    '  ""|*[!a-zA-Z0-9_.-]*|[!a-zA-Z0-9]*) echo "Invalid Mori server ID" >&2; exit 2 ;;',
    'esac',
    'if command -v sha256sum >/dev/null 2>&1; then',
    '  kettu_scope=$(printf %s "$MORI_SERVER_ID" | sha256sum) || exit 1',
    'else',
    '  kettu_scope=$(printf %s "$MORI_SERVER_ID" | shasum -a 256) || exit 1',
    'fi',
    'kettu_scope=$(printf %s "$kettu_scope" | cut -c1-24)',
    '[ "${#kettu_scope}" -eq 24 ] || { echo "Cannot hash the Mori server ID" >&2; exit 1; }',
    'MORI_INSTALL_ROOT="$HOME/.local/share/mori/ssh/$kettu_scope"',
    'MORI_DAEMON_DATA="$HOME/.local/share/mori/servers/$kettu_scope"',
    'export MORI_SERVER_ID MORI_INSTALL_ROOT MORI_DAEMON_DATA',
    '',
  ].join('\n')
}
