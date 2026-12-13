import { Suspense } from "react";
import Link from "next/link";
import ArticleCard from "@/components/ArticleCard";
import ProfileCard, { ProfileUser } from "@/components/ProfileCard";
import PaginationClient from "./PaginationClient";
import {
  getArticlesServer,
  getCategoriesServer,
  getUserProfileServer,
  ArticleSummary,
  Category,
} from "@/lib/api";

// 站点主人：左侧个人信息卡片永远展示这个人的资料，
// 与当前是谁登录无关。可通过环境变量覆盖，避免改代码。
const OWNER_USERNAME = process.env.NEXT_PUBLIC_OWNER_USERNAME || "caoyu";

interface Props {
  searchParams: { page?: string; category?: string; tag?: string };
}

export default async function HomePage({ searchParams }: Props) {
  const page = Number(searchParams.page) || 0;
  const category = searchParams.category || undefined;
  const tag = searchParams.tag || undefined;

  let articles: ArticleSummary[] = [];
  let totalPages = 0;
  let totalElements = 0;
  let categories: Category[] = [];
  let owner: ProfileUser | null = null;

  try {
    const [articlesData, cats] = await Promise.all([
      getArticlesServer({ page, size: 12, category, tag }),
      getCategoriesServer(),
    ]);
    articles = articlesData.content;
    totalPages = articlesData.totalPages;
    totalElements = articlesData.totalElements;
    categories = cats;
  } catch {
    // API 暂不可用时展示空状态
  }

  // 个人资料独立获取，失败也不影响文章列表渲染
  try {
    owner = (await getUserProfileServer(OWNER_USERNAME)) as ProfileUser;
  } catch {
    owner = null;
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* 左侧：个人介绍，对所有访客可见 */}
      <aside className="w-full lg:w-72 shrink-0 space-y-6">
        <ProfileCard user={owner} />

        {/* 分类导航 */}
        {categories.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900 mb-4">分类</h2>
            <ul className="space-y-2">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/?category=${cat.slug}`}
                    className="flex items-center justify-between text-sm text-gray-600 hover:text-blue-600 transition-colors py-1"
                  >
                    <span>{cat.name}</span>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                      {cat.articleCount}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* 右侧：文章列表 */}
      <div className="flex-1 min-w-0">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {category
              ? `分类：${categories.find((c) => c.slug === category)?.name ?? category}`
              : tag
              ? `标签：#${tag}`
              : "最新文章"}
          </h1>
          {totalElements > 0 && (
            <p className="text-gray-500 text-sm">共 {totalElements} 篇文章</p>
          )}
        </div>

        {articles.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-500 text-lg">暂无文章</p>
            {!category && !tag && (
              <p className="text-gray-400 text-sm mt-2">稍后再来看看吧。</p>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-6 grid-cols-1 xl:grid-cols-2">
              {articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
            {totalPages > 1 && (
              <Suspense fallback={null}>
                <PaginationClient currentPage={page} totalPages={totalPages} />
              </Suspense>
            )}
          </>
        )}
      </div>
    </div>
  );
}