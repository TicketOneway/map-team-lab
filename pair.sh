#!/bin/sh
# Two-person MAP exercise. Only the coordination branch is written.
set -eu
cd "$(dirname "$0")"
s=tools/multi-agent-protocol/scripts
export MAP_UPDATE_CHECK=0 MAP_STATUS_DETECT=0 MAP_REMOTE=origin MAP_BRANCH=coordination
die() { echo "$*" >&2; exit 2; }
test -f "$s/lib.sh" && test -d .git || die "请在独立克隆的 map-team-lab 根目录运行。"
test "$(git remote get-url origin)" = "$(git remote get-url --push origin)" || die "请检查 origin 的读写地址。"
case "$(git remote get-url origin)" in
  */map-team-lab|*/map-team-lab.git|*:map-team-lab.git) ;;
  *) die "这个脚本只用于 map-team-lab 测试仓库。" ;;
esac
case "$1" in
  inbox)
    case "${2:-}" in sim|control) ;; *) die "用法：bash pair.sh inbox sim 或 bash pair.sh inbox control" ;; esac
    sh "$s/inbox.sh" --show "$2" || { rc=$?; if [ "$rc" = 1 ]; then echo '暂无未读消息。'; else exit "$rc"; fi; }
    exit 0 ;;
  status) exec sh "$s/status.sh" --all ;;
  ask)
    case "${2:-}" in 50|100|125|200|250|500) ;; *) die "请选择频率 50、100、125、200、250 或 500。" ;; esac
    me=control
    other=sim
    kind=question
    refs=''
    body="模拟控制频率改为 $2 Hz，每个控制周期是多少毫秒？请只计算，不改设备。"
    task='等待仿真端验证控制周期' ;;
  reply)
    case "${2:-}" in ''|*[!0-9]*|????*) die "请给出整数毫秒数，例如 bash pair.sh reply 10。" ;; esac
    me=sim
    other=control
    kind=answer
    queue=$(sh "$s/inbox.sh" sim) || { rc=$?; if [ "$rc" = 1 ]; then die "没有待回复的控制问题。"; else exit "$rc"; fi; }
    refs=$(printf '%s\n' "$queue" | head -n 1)
    case "$refs" in messages/*_control_question.md) ;; *) die "首条未读不是控制端问题，请先检查 inbox sim。" ;; esac
    body="仿真端计算结果为 $2 ms，未操作实机。"
    task='已回传控制周期' ;;
  *) die "用法：bash pair.sh ask 125 | inbox sim | reply 8 | inbox control | status" ;;
esac
export GIT_AUTHOR_NAME="$me" GIT_COMMITTER_NAME="$me"
export GIT_AUTHOR_EMAIL="$me@example.invalid" GIT_COMMITTER_EMAIL="$me@example.invalid"
if [ "$kind" = question ]; then sh "$s/init-coordination.sh"; fi
draft=$(mktemp)
trap 'rm -f "$draft"' EXIT
printf 'type: %s\nfrom: %s\nto: %s\nrefs: %s\n\n%s\n' "$kind" "$me" "$other" "$refs" "$body" >"$draft"
sh "$s/send.sh" --result "$draft"
printf '# Status: %s\n\n- Role: line\n- Branch: main\n- Task: %s\n- Area: simulated\n- State: idle\n- Last-read: \n- Updated: \n\n## Environment\n\n- Protocol: \n- Agent: MAP pair exercise\n' "$me" "$task" >"$draft"
sh "$s/status.sh" "$me" "$draft"
if [ "$kind" = answer ]; then sh "$s/mark-read.sh" sim "$refs"; fi
