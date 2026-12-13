# Git 门禁与自动部署

本文说明如何用 Git 管理本项目，并通过**服务端门禁**保证质量、合并后**自动部署**到服务器。

## 一、整体流程

```
功能分支 push
     │
     ▼
┌──────────────────┐
│  提 PR / MR      │  直接 push main 被禁止
└────────┬─────────┘
         ▼
┌──────────────────────────────────┐
│  CI 门禁（.gitee/workflows/）     │
│  · backend.yml：编译 + 单元测试   │
│  · frontend.yml：tsc + next build│
│  任一失败 → 合并按钮不可点        │
└────────┬─────────────────────────┘
         │ 全部通过 + 审批通过
         ▼
┌──────────────────┐
│  合并到 main     │
└────────┬─────────┘
         ▼
┌──────────────────┐
│  Webhook 回调    │  POST /hooks/weblog-deploy
└────────┬─────────┘
         ▼
┌──────────────────────────────────┐
│  服务器自动部署                   │
│  git reset --hard origin/main    │
│  docker compose up -d --build    │
│  健康检查 → 完成                  │
└──────────────────────────────────┘
```

## 二、三层防线

| 层级 | 位置 | 作用 | 能否绕过 |
|------|------|------|----------|
| **本地 pre-push** | `.git/hooks/pre-push` | 推送前编译/类型检查，早发现错误 | ✅ `--no-verify` 可绕过 |
| **服务端 CI** | `.gitee/workflows/*.yml` | 真正门禁，失败则禁止合并 | ❌ 无法绕过 |
| **分支保护** | 代码平台设置 | 禁止直推 main、强制 MR | ❌ 管理员可关闭 |

> ⚠️ **只有服务端 CI 和分支保护算真正的门禁**。本地钩子只是个人习惯养成工具。

## 三、仓库初始化（本地）

```bash
# 已初始化，如需重新开始：
git init -b main
git add -A
git commit -m "chore: 初始化项目"
```

### 关联远程仓库

```bash
# Gitee
git remote add origin https://gitee.com/你的用户名/weblog.git
# 或阿里云 Codeup
# git remote add origin https://codeup.aliyun.com/你的组织/weblog.git

git push -u origin main
```

### 安装本地钩子

```bash
# 每次 clone 后执行一次
cp scripts/pre-push .git/hooks/pre-push
chmod +x .git/hooks/pre-push
```

## 四、代码平台设置

以下以 **Gitee** 为例，Codeup / Gitea / GitHub 设置大同小异。

### 1. 开启分支保护

仓库 → 管理 → 分支设置 → 保护分支 → 新建

- 分支：`main`
- 允许推送：**仅允许管理员**
- 允许合并：所有人
- 要求 PR 审批：至少 1 人（单人项目可关闭）
- **要求流水线通过**：✅ 勾选

> 这一步是门禁生效的关键。没有它，CI 失败也能强行合并。

### 2. 配置流水线

项目已包含 `.gitee/workflows/backend.yml` 与 `frontend.yml`，push 后 Gitee Go 会自动识别。

在「流水线」页面确认两个任务已启用即可。

### 3. 配置 Webhook

仓库 → 管理 → WebHooks → 添加

| 字段 | 值 |
|------|-----|
| URL | `http://8.137.53.45:9000/hooks/weblog-deploy` |
| 密码/密钥 | 安装脚本输出的 `WEBHOOK_SECRET` |
| 触发事件 | Push（仅 `main`） |

> Gitee 的密钥会放在 `X-Gitee-Token` 请求头，webhook 服务用它做 HMAC-SHA256 校验。

## 五、服务器端配置

### 1. 部署项目（首次）

见 `DEPLOY.md`，用 `deploy-nodeploy.sh` 完成首次部署。

### 2. 让项目成为 Git 仓库

```bash
cd /opt/weblog
git init
git remote add origin https://gitee.com/你的用户名/weblog.git
git fetch origin
git reset --hard origin/main
```

> ⚠️ `.env` 与 `nginx/certbot/` 已在 `.gitignore` 中，reset 不会覆盖它们。

### 3. 安装 Webhook 服务

把 `scripts/` 同步到服务器后执行：

```bash
cd /opt/weblog
chmod +x scripts/*.sh
sh scripts/setup-webhook.sh
```

脚本会：
1. 下载 `webhook` 二进制到 `/usr/local/bin/`
2. 生成 `/etc/webhook/hooks.json`（含随机密钥、HMAC 校验、main 分支过滤）
3. 创建并启动 `webhook.service`
4. 在输出中打印 **Webhook URL 与密钥**（用于填到代码平台）

### 4. 放行端口

阿里云安全组放行 **9000**（Webhook 端口）。

更安全的做法：只允许 Gitee 的出口 IP 访问，避免公网暴露。

## 六、日常开发流程

```bash
# 1. 从最新 main 拉功能分支
git checkout main && git pull
git checkout -b feat/profile-avatar

# 2. 改代码并提交
git add -A
git commit -m "feat: 支持头像上传"

# 3. 推送（本地钩子会自动编译/类型检查）
git push -u origin feat/profile-avatar

# 4. 在网页提 PR，等 CI 变绿、审批通过后合并

# 5. 合并后服务器自动部署，无需手动操作
```

## 七、常用运维命令

```bash
cd /opt/weblog

# 查看部署日志
tail -f /var/log/weblog-deploy.log

# 查看 webhook 服务状态
systemctl status webhook

# 手动触发一次部署（跳过 webhook）
sh scripts/deploy-on-server.sh

# 查看容器
docker compose -f docker-compose.prod.yml ps

# 回滚到上一个提交
git reset --hard HEAD~1
sh scripts/deploy-on-server.sh
```

## 八、常见问题

**Q：CI 一直排队或失败，提示 Maven 下载超时**
A：检查 `.gitee/workflows/backend.yml` 中的阿里云镜像配置是否生效。

**Q：Webhook 触发了但没部署**
A：`tail -f /var/log/weblog-deploy.log`。常见原因是 `.env` 缺失或存在未提交的本地改动（脚本会拒绝覆盖）。

**Q：服务器 git pull 有冲突**
A：脚本用 `git reset --hard origin/main`，不会冲突。但会**丢弃服务器上的手工修改**，所以不要在服务器上直接改代码。

**Q：改了前端代码，图片/接口地址不对**
A：`NEXT_PUBLIC_API_URL` 是构建期内联的。生产环境由 `docker-compose.prod.yml` 传入 `.env` 中的 `PUBLIC_BASE_URL`，改完需重新构建前端镜像（`--build` 已包含）。

**Q：如何禁止管理员误推 main**
A：插件层面可用 `update` 钩子；简单做法是让管理员也走 MR 流程，靠规范约束。