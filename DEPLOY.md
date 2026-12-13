# Weblog 部署包 - 快速开始

## 三步部署

### 1. 上传
在本地 Windows 执行（把 IP 换成 8.137.53.45 已有）：

```powershell
scp C:\Users\31168\Project\weblog-deploy.zip root@8.137.53.45:/root/
```

### 2. 解压
SSH 登录服务器：

```bash
ssh root@8.137.53.45
apt update && apt install -y unzip        # CentOS 用 yum install -y unzip
mkdir -p /opt/weblog
cd /opt/weblog
unzip -o /root/weblog-deploy.zip
chmod +x deploy-nodeploy.sh
```

### 3. 部署

```bash
cd /opt/weblog
sh deploy-nodeploy.sh
```

脚本会依次：装 Docker → 停旧服务 → 配镜像加速 → 生成随机密码 → 构建启动 → 签 HTTPS 证书 → 切 HTTPS 配置。

首次构建约 5-15 分钟。

## 部署前检查

```bash
# 域名解析是否指向本机
nslookup caoyu.xin

# 端口占用情况
ss -tlnp | grep -E ':80|:443'
```

阿里云安全组需放行：**80、443、22**。无需放行 3000 / 8080 / 5432。

## 部署后

- 前台：https://caoyu.xin
- 后台：https://caoyu.xin/admin/articles
- 账号：admin@weblog.com / admin123

## 常用运维命令

```bash
cd /opt/weblog

# 查看状态
docker compose -f docker-compose.prod.yml ps

# 查看日志
docker compose -f docker-compose.prod.yml logs -f backend
docker compose -f docker-compose.prod.yml logs -f frontend
docker compose -f docker-compose.prod.yml logs -f nginx

# 更新代码后重建
docker compose -f docker-compose.prod.yml up -d --build

# 证书续期（Let's Encrypt 90 天有效）
docker run --rm \
  -v /opt/weblog/nginx/certbot/conf:/etc/letsencrypt \
  -v /opt/weblog/nginx/certbot/www:/var/www/certbot \
  certbot/certbot renew --webroot -w /var/www/certbot
docker exec weblog-nginx nginx -s reload
```

## 故障排查

**证书签发失败**：确认 80 端口未被占用、域名已解析、安全组已放行。

**前端白屏 / API 报错**：检查 `.env` 中 `PUBLIC_BASE_URL=https://caoyu.xin`，改过需重新构建前端。

**构建太慢**：脚本已配置 Docker 镜像加速；若仍慢，检查 `/etc/docker/daemon.json`。
## 部署记录

- 2025-12-14：配置 Webhook 自动部署，验证完整链路
- 2026-12-14 03:30：重新触发自动部署验证
