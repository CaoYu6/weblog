import Link from "next/link";

export interface ProfileUser {
  id: number;
  username: string;
  nickname: string | null;
  bio: string | null;
  avatarUrl: string | null;
  role: string;
  createdAt: string;
  articleCount?: number;
}

const TECH_STACK = ["Java", "Spring Boot", "PostgreSQL", "Next.js", "Docker"];

/**
 * 站点主人资料卡片。
 *
 * 注意：本组件只负责展示传入的 user，不读取任何登录态。
 * 左侧卡片必须永远显示站点主人（caoyu）的资料，
 * 不能因为访问者登录成其他人就切换成对方的信息。
 */
export default function ProfileCard({ user }: { user: ProfileUser | null }) {
  // 资料加载失败时的降级展示。
  // 这里不能回退到"当前登录用户"，否则会违背"左侧永远是站点主人"的约定。
  const nickname = user?.nickname || user?.username || "草鱼";
  const username = user?.username || "caoyu";
  const bio =
    user?.bio ||
    "目前从事于 Java 软件开发，刚刚接触开源，想要成为一名开源贡献者，不断学习提升自己。";
  const initial = nickname.slice(0, 1);
  const articleCount = user?.articleCount ?? 0;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* 顶部渐变装饰条 */}
      <div className="h-16 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

      <div className="px-5 pb-5">
        {/* 头像：上移压在渐变条上 */}
        <div className="-mt-8 mb-3">
          {user?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt={nickname}
              className="w-16 h-16 rounded-full border-4 border-white object-cover bg-gray-100"
            />
          ) : (
            <div className="w-16 h-16 rounded-full border-4 border-white bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-semibold">
              {initial}
            </div>
          )}
        </div>

        {/* 昵称 + 用户名 */}
        <div className="mb-3">
          <h2 className="text-lg font-bold text-gray-900 leading-tight">
            {nickname}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">@{username}</p>
        </div>

        {/* 简介 */}
        <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
          {bio}
        </p>

        {/* 数据统计 */}
        <div className="flex gap-6 mt-4 pt-4 border-t border-gray-100">
          <div>
            <div className="text-lg font-semibold text-gray-900 leading-none">
              {articleCount}
            </div>
            <div className="text-[11px] text-gray-400 mt-1">篇文章</div>
          </div>
        </div>

        {/* 技术栈 */}
        <div className="flex flex-wrap gap-1.5 mt-4">
          {TECH_STACK.map((tag) => (
            <span
              key={tag}
              className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* 分隔线 + 链接 */}
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
          <Link
            href={`/users/${username}`}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            个人主页
          </Link>
          <a
            href="https://github.com/CaoYu6"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 .5C5.73.5.5 5.73.5 12a11.5 11.5 0 007.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 015.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.26 5.7.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.5 11.5 0 0023.5 12C23.5 5.73 18.27.5 12 .5z" />
            </svg>
            GitHub
          </a>
        </div>
      </div>
    </div>
  );
}