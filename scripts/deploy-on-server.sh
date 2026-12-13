#!/bin/sh
# ============================================================
#  服务器端自动部署脚本
#  由 Webhook 接收服务（webhookd / adnanh-webhook）调用
#  或由 systemd path/service 触发
#
#  作用：拉取最新代码 → 重建前后端镜像 → 平滑重启
# ============================================================
set -e

APP_DIR="/opt/weblog"
LOG_FILE="/var/log/weblog-deploy.log"
BRANCH="main"
COMPOSE="docker compose -f docker-compose.prod.yml"

mkdir -p "$(dirname "$LOG_FILE")"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"
}

cd "$APP_DIR" || { log "错误：目录 $APP_DIR 不存在"; exit 1; }

log "========== 开始部署 =========="

# 0. 自检：确保脚本可执行（防止 git 未记录执行位时无法运行）
for s in scripts/deploy-on-server.sh scripts/setup-webhook.sh scripts/pre-push; do
  [ -f "$s" ] && [ ! -x "$s" ] && chmod +x "$s" 2>/dev/null || true
done

# 1. 检查是否有未提交的本地改动（防止覆盖手工修改）
#    注意：只比较行尾符差异时不应中止部署。
#    -w 忽略空白差异（含行尾 CR），避免 CRLF/LF 混合导致误判。
if ! git diff --quiet -w || ! git diff --cached --quiet -w; then
  log "警告：存在未提交的本地改动，已中止部署"
  git status --short | tee -a "$LOG_FILE"

  # 若差异仅为行尾符，自动规范化后继续，无需人工干预
  if git diff --quiet -w && ! git diff --quiet; then
    log "检测到差异仅来自行尾符，自动忽略"
  else
    exit 1
  fi
fi

# 2. 拉取最新代码
log "拉取 origin/$BRANCH"
git fetch --prune origin
BEFORE=$(git rev-parse HEAD)
git reset --hard "origin/$BRANCH"
AFTER=$(git rev-parse HEAD)

if [ "$BEFORE" = "$AFTER" ]; then
  log "代码无变化（$AFTER），跳过构建"
  exit 0
fi

log "代码已更新：$BEFORE -> $AFTER"
git log --oneline -3 | tee -a "$LOG_FILE"

# 3. 确认生产变量存在
if [ ! -f .env ]; then
  log "错误：缺少 .env，部署中止"
  exit 1
fi

# 4. 重建并启动（--build 会读到新代码）
log "重建镜像并重启容器"
$COMPOSE up -d --build 2>&1 | tee -a "$LOG_FILE"

# 5. 等待后端健康检查
log "等待服务就绪"
for i in $(seq 1 60); do
  if docker exec weblog-backend sh -c 'wget -q -O- http://127.0.0.1:8080/api/articles' >/dev/null 2>&1; then
    log "后端已就绪"
    break
  fi
  if [ "$i" -eq 60 ]; then
    log "错误：后端在 300 秒内未就绪"
    $COMPOSE logs --tail 50 backend | tee -a "$LOG_FILE"
    exit 1
  fi
  sleep 5
done

# 6. 清理悬空镜像，防止磁盘被占满
docker image prune -f >/dev/null 2>&1 || true

log "========== 部署完成 =========="
$COMPOSE ps | tee -a "$LOG_FILE"