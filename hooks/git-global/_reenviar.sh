reenviar() {
  hook=$1
  shift
  propio="$(git rev-parse --git-common-dir 2>/dev/null)/hooks/$hook"
  [ -f "$propio" ] && [ -x "$propio" ] || return 0
  "$propio" "$@"
}
