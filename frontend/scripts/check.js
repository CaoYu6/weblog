/**
 * 前端门禁：类型检查 + 构建
 * 任何类型错误都会导致构建失败，从而阻止合并
 */
"use strict";
const { execSync } = require("child_process");

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

function run(cmd, env = {}) {
  console.log(`\n>>> ${cmd}`);
  execSync(cmd, {
    stdio: "inherit",
    cwd: __dirname,
    env: { ...process.env, ...env },
  });
}

try {
  // 1. 类型检查（不产出文件，纯校验）
  run("npx tsc --noEmit");

  // 2. 生产构建（含 ESLint 与页面预渲染）
  run("npm run build", {
    NEXT_PUBLIC_API_URL: apiBase,
    API_URL_INTERNAL: apiBase,
  });

  console.log("\n✅ 前端检查全部通过");
} catch (err) {
  console.error("\n❌ 前端检查失败");
  process.exit(1);
}