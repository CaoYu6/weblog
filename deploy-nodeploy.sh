#!/bin/sh
# ============================================================
#  Weblog 阿里云一键部署脚本（无需 Git，直接使用已解压的目录）
#  用法：把本文件和项目一起放到 /opt/weblog 下，然后执行
#        cd /opt/weblog && sh deploy-nodeploy.sh
# ============================================================
set -e

DOMAIN="caoyu.xin"
APP_DIR="/opt/weblog"
ACME_EMAIL="${ACME_EMAIL:-}"

log() { echo ""; echo "===== $1 ====="; }

log "[1/7] 检查 Docker"
if ! command -v docker >/dev/null 2>&1; then
  echo "未安装 Docker，正在安装（使用阿里云镜像加速）..."
  curl -fsSL https://get.docker.com | sh -s -- --mirror Aliyun
  systemctl enable --now docker
fi
docker --version
docker compose version

log "[2/7] 停掉并清理旧博客服务"
for c in nginx mysql minio; do
  docker rm -f "$c" 2>/dev/null || true
done
if pgrep -f "java -jar we" >/dev/null 2>&1; then
  pkill -f "java -jar we" || true
  echo "已停止宿主机 Java 博客进程"
fi
if systemctl is-active --quiet nginx 2>/dev/null; then
  systemctl stop nginx
  systemctl disable nginx
  echo "已停止宿主机 nginx"
fi
echo "旧服务清理完成"

log "[3/7] 配置 Docker 镜像加速"
mkdir -p /etc/docker
cat > /etc/docker/daemon.json <<'JSON'
{
  "registry-mirrors": [
    "https://docker.m.daocloud.io",
    "https://hub-mirror.c.163.com",
    "https://mirror.baidubce.com"
  ]
}
JSON
systemctl restart docker 2>/dev/null || true
echo "镜像加速已配置"

log "[4/7] 准备环境变量"
cd "$APP_DIR"
if [ ! -f .env ]; then
  cp .env.example .env
  DB_PW=$(head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
  JWT=$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 40)
  sed -i "s|^DB_PASSWORD=.*|DB_PASSWORD=$DB_PW|" .env
  sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$JWT|" .env
  sed -i "s|^PUBLIC_BASE_URL=.*|PUBLIC_BASE_URL=https://$DOMAIN|" .env
  [ -n "$ACME_EMAIL" ] && sed -i "s|^ACME_EMAIL=.*|ACME_EMAIL=$ACME_EMAIL|" .env
  echo "已生成 .env（密码与密钥已随机生成）"
else
  echo ".env 已存在，跳过"
fi

log "[5/7] 构建并启动服务（首次约 5-15 分钟）"
mkdir -p nginx/conf.d nginx/certbot/conf nginx/certbot/www
docker compose -f docker-compose.prod.yml up -d --build

echo "等待服务就绪..."
for i in $(seq 1 40); do
  if docker exec weblog-backend sh -c 'wget -q -O- http://127.0.0.1:8080/api/articles' >/dev/null 2>&1; then
    echo "后端已就绪"
    break
  fi
  sleep 5
done
docker compose -f docker-compose.prod.yml ps

log "[6/7] 签发 HTTPS 证书"
EMAIL=$(grep '^ACME_EMAIL=' .env | cut -d= -f2-)
if [ -z "$EMAIL" ] || [ "$EMAIL" = "your-email@example.com" ]; then
  EMAIL="${ACME_EMAIL:-admin@$DOMAIN}"
fi
if [ -f "nginx/certbot/conf/live/$DOMAIN/fullchain.pem" ]; then
  echo "证书已存在，跳过签发"
else
  docker run --rm \
    -v "$APP_DIR/nginx/certbot/conf:/etc/letsencrypt" \
    -v "$APP_DIR/nginx/certbot/www:/var/www/certbot" \
    certbot/certbot certonly --webroot -w /var/www/certbot \
    -d "$DOMAIN" -d "www.$DOMAIN" \
    --email "$EMAIL" --agree-tos --no-eff-email --non-interactive
fi

log "[7/7] 启用 HTTPS 配置并重载 Nginx"
cp nginx/server.prod.conf nginx/conf.d/default.conf
docker exec weblog-nginx nginx -t
docker exec weblog-nginx nginx -s reload

echo ""
echo "======================================================"
echo " 部署完成！"
echo "   访问地址： https://$DOMAIN"
echo "   后台地址： https://$DOMAIN/admin/articles"
echo "   管理员：   admin@weblog.com / admin123"
echo "   ⚠️ 请立即登录修改默认密码"
echo "======================================================"