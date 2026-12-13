"use client";

import { useState, useEffect, useRef } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { updateMe, uploadFile } from "@/lib/api";

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
}

function SettingsContent() {
  const { user, refresh } = useAuth();
  const [form, setForm] = useState({
    nickname: "",
    bio: "",
    avatarUrl: "",
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [initialized, setInitialized] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user && !initialized) {
      setForm({
        nickname: user.nickname || "",
        bio: user.bio || "",
        avatarUrl: user.avatarUrl || "",
      });
      setInitialized(true);
    }
  }, [user, initialized]);

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  // 选择本地图片 → 上传 → 回填 URL
  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // 前端先做一次校验，减少无效请求
    if (!file.type.startsWith("image/")) {
      setError("请选择图片文件（jpg / png / gif / webp）");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("图片不能超过 5MB");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");
    try {
      const url = await uploadFile(file);
      update("avatarUrl", url);
      setSuccess("头像已上传，点击下方「保存修改」生效");
    } catch {
      setError("头像上传失败，请重试");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function clearAvatar() {
    update("avatarUrl", "");
    setSuccess("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");

    try {
      await updateMe({
        nickname: form.nickname || undefined,
        bio: form.bio || undefined,
        // 注意：这里必须传空字符串而不是 undefined，
        // 否则「移除头像」会因为字段未发送而失效
        avatarUrl: form.avatarUrl,
      });
      setSuccess("个人资料已更新");
      await refresh();
      // 通知导航栏头像即时刷新
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth-change"));
      }
    } catch (err: any) {
      setError(err.message || "保存失败，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto mt-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">个人设置</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">个人资料</h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          {success && (
            <div className="bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg border border-green-100">
              {success}
            </div>
          )}
          {error && (
            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg border border-red-100">
              {error}
            </div>
          )}

          {/* 头像：预览 + 上传 + 移除 */}
          <div className="flex items-center gap-5">
            {form.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.avatarUrl}
                alt="头像预览"
                className="w-20 h-20 rounded-full object-cover ring-2 ring-gray-100 bg-gray-50"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-2xl font-bold ring-2 ring-gray-100">
                {(form.nickname || user?.username || "?")[0].toUpperCase()}
              </div>
            )}

            <div className="flex-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  {uploading ? "上传中..." : "上传头像"}
                </button>
                {form.avatarUrl && (
                  <button
                    type="button"
                    onClick={clearAvatar}
                    className="px-4 py-2 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    移除
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                支持 JPG / PNG / GIF / WebP，不超过 5MB，建议正方形图片
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="nickname" className="block text-sm font-medium text-gray-700 mb-1">
              昵称
            </label>
            <input
              id="nickname"
              type="text"
              value={form.nickname}
              onChange={(e) => update("nickname", e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              placeholder="展示在文章和评论中的名字"
            />
          </div>

          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">
              个人简介
            </label>
            <textarea
              id="bio"
              value={form.bio}
              onChange={(e) => update("bio", e.target.value)}
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none transition-all resize-y"
              placeholder="介绍一下自己..."
            />
          </div>

          <div>
            <label htmlFor="avatarUrl" className="block text-sm font-medium text-gray-700 mb-1">
              头像地址
              <span className="text-gray-400 font-normal ml-1">（上传后自动填写，也可粘贴外链）</span>
            </label>
            <input
              id="avatarUrl"
              // 不能用 type="url"：上传接口返回的是相对路径 /uploads/xxx，
              // 浏览器的 URL 校验会拒绝它，导致表单无法提交。
              type="text"
              value={form.avatarUrl}
              onChange={(e) => update("avatarUrl", e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              placeholder="/uploads/... 或 https://example.com/avatar.jpg"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || uploading}
              className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "保存中..." : "保存修改"}
            </button>
          </div>
        </form>
      </div>

      {/* 账号信息 */}
      <div className="bg-white rounded-xl border border-gray-200 p-8 mt-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">账号信息</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">用户名</dt>
            <dd className="font-medium text-gray-900">{user?.username}</dd>
          </div>
          <div>
            <dt className="text-gray-500">角色</dt>
            <dd className="font-medium text-gray-900">{user?.role}</dd>
          </div>
          <div>
            <dt className="text-gray-500">注册时间</dt>
            <dd className="font-medium text-gray-900">
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString("zh-CN") : "—"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}