#!/bin/sh
# ============================================================
#  Weblog 阿里云部署脚本
#  在服务器上以 root 执行：sh deploy.sh
# ============================================================
set -e

DOMAIN="caoyu.xin"
APP_DIR="/opt/weblog"
REPO="${REPO:-}"   # 如 https://github.com/you/weblog.git
ACME_EMAIL="${ACME_EMAIL:-}"

echo "===== [1/7] 检查 Docker ====="
if ! command -v docker >/dev/null 2>&1; then
  echo "未安装 Docker，正在安装..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
fi
docker --version
docker compose version

echo "===== [2/7] 停掉并清理旧博客服务 ====="
# 旧容器（nginx / mysql / minio）
for c in nginx mysql minio; do
  docker rm -f "$c" 2>/dev/null || true
done
# 宿主机上裸跑的 java 博客
if pgrep -f "java -jar we" >/dev/null 2>&1; then
  pkill -f "java -jar we" || true
  echo "已停止宿主机 Java 博客进程"
fi
# 宿主机 nginx
if systemctl is-active --quiet nginx 2>/dev/null; then
  systemctl stop nginx
  systemctl disable nginx
  echo "已停止宿主机 nginx"
fi
echo "旧服务清理完成"

echo "===== [3/7] 拉取项目代码 ====="
if [ -z "$REPO" ]; then
  echo "请在环境变量中提供 REPO，例如："
  echo "  REPO=https://github.com/you/weblog.git sh deploy.sh"
  echo "或手动把项目上传到 $APP_DIR 后重新执行本脚本"
  exit 1
fi
mkdir -p "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR" && git pull --ff-only
else
  rm -rf "$APP_DIR"
  git clone "$REPO" "$APP_DIR"
  cd "$APP_DIR"
fi

echo "===== [4/7] 准备环境变量 ====="
if [ ! -f .env ]; then
  cp .env.example .env
  # 自动生成强随机密码与密钥
  DB_PW=$(head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
  JWT=$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 40)
  sed -i "s|^DB_PASSWORD=.*|DB_PASSWORD=$DB_PW|" .env
  sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$JWT|" .env
  [ -n "$ACME_EMAIL" ] && sed -i "s|^ACME_EMAIL=.*|ACME_EMAIL=$ACME_EMAIL|" .env
  echo "已生成 .env（数据库密码与 JWT 密钥已随机生成）"
else
  echo ".env 已存在，跳过生成"
fi

echo "===== [5/7] 构建并启动服务 ====="
mkdir -p nginx/conf.d nginx/certbot/conf nginx/certbot/www
docker compose -f docker-compose.prod.yml up -d --build
echo "等待服务就绪..."
sleep 25
docker compose -f docker-compose.prod.yml ps

echo "===== [6/7] 签发 HTTPS 证书 ====="
EMAIL=$(grep '^ACME_EMAIL=' .env | cut -d= -f2-)
if [ -z "$EMAIL" ] || [ "$EMAIL" = "your-email@example.com" ]; then
  EMAIL="${ACME_EMAIL:-admin@$DOMAIN}"
fi
if [ -f "nginx/certbot/conf/live/$DOMAIN/fullchain.pem" ]; then
  echo "证书已存在，跳过签发"
else
  docker run --rm \
    -v "$PWD/nginx/certbot/conf:/etc/letsencrypt" \
    -v "$PWD/nginx/certbot/www:/var/www/certbot" \
    certbot/certbot certonly --webroot -w /var/www/certbot \
    -d "$DOMAIN" -d "www.$DOMAIN" \
    --email "$EMAIL" --agree-tos --no-eff-email --non-interactive
fi

echo "===== [7/7] 启用 HTTPS 配置并重载 ====="
cp nginx/server.prod.conf nginx/conf.d/default.conf
docker exec weblog-nginx nginx -t
docker exec weblog-nginx nginx -s reload

echo ""
echo "======================================================"
echo " 部署完成！"
echo "   访问地址： https://$DOMAIN"
echo "   首次登录： admin@weblog.com / admin123（请立即修改）"
echo "======================================================"