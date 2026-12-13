#!/bin/sh
# ============================================================
#  Webhook 接收服务安装脚本
#  使用 adnanh/webhook：轻量、单二进制、支持签名校验
#  在服务器上以 root 执行：sh scripts/setup-webhook.sh
# ============================================================
set -e

WEBHOOK_PORT="${WEBHOOK_PORT:-9000}"
WEBHOOK_SECRET="${WEBHOOK_SECRET:-}"
APP_DIR="/opt/weblog"

echo "===== [1/5] 安装 webhook 二进制 ====="
if ! command -v webhook >/dev/null 2>&1; then
  ARCH=$(uname -m)
  case "$ARCH" in
    x86_64)  WH_ARCH="linux-amd64" ;;
    aarch64) WH_ARCH="linux-arm64" ;;
    *) echo "不支持的架构：$ARCH"; exit 1 ;;
  esac
  VERSION="2.8.3"
  curl -fsSL -o /tmp/webhook.tar.gz \
    "https://github.com/adnanh/webhook/releases/download/${VERSION}/webhook-${WH_ARCH}.tar.gz"
  tar -xzf /tmp/webhook.tar.gz -C /tmp
  install -m 0755 "/tmp/webhook-${WH_ARCH}/webhook" /usr/local/bin/webhook
  rm -rf /tmp/webhook.tar.gz "/tmp/webhook-${WH_ARCH}"
fi
webhook --version | head -1

echo "===== [2/5] 生成 webhook 配置 ====="
mkdir -p /etc/webhook
if [ -z "$WEBHOOK_SECRET" ]; then
  WEBHOOK_SECRET=$(head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32)
fi

cat > /etc/webhook/hooks.json <<EOF
[
  {
    "id": "weblog-deploy",
    "execute-command": "$APP_DIR/scripts/deploy-on-server.sh",
    "command-working-directory": "$APP_DIR",
    "response-message": "Deployment triggered",
    "trigger-rule": {
      "and": [
        {
          "match": {
            "type": "payload-hmac-sha256",
            "secret": "$WEBHOOK_SECRET",
            "parameter": {
              "source": "header",
              "name": "X-Gitee-Token"
            }
          }
        },
        {
          "match": {
            "type": "value",
            "value": "refs/heads/main",
            "parameter": {
              "source": "payload",
              "name": "ref"
            }
          }
        }
      ]
    }
  }
]
EOF
echo "配置已写入 /etc/webhook/hooks.json"

echo "===== [3/5] 创建 systemd 服务 ====="
cat > /etc/systemd/system/webhook.service <<EOF
[Unit]
Description=Webhook receiver for weblog auto deploy
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=simple
ExecStart=/usr/local/bin/webhook -hooks /etc/webhook/hooks.json -port $WEBHOOK_PORT -verbose -hotreload
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now webhook
systemctl restart webhook
sleep 2
systemctl status webhook --no-pager | head -12

echo "===== [4/5] 准备部署脚本 ====="
chmod +x "$APP_DIR/scripts/deploy-on-server.sh"
mkdir -p /var/log
touch /var/log/weblog-deploy.log

echo "===== [5/5] 完成 ====="
cat <<INFO

========================================================
Webhook 服务已启动，监听端口：$WEBHOOK_PORT

请在代码托管平台配置 Webhook：
  URL：        http://8.137.53.45:$WEBHOOK_PORT/hooks/weblog-deploy
  Content-Type：application/json
  密钥/密码：  $WEBHOOK_SECRET
  触发事件：   Push（仅 main 分支）

⚠️ 请务必在阿里云安全组放行 $WEBHOOK_PORT 端口，
   或只允许代码平台的回调 IP 访问。

查看部署日志：
  tail -f /var/log/weblog-deploy.log
========================================================
INFO