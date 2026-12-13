import { notFound } from "next/navigation";
import ArticleCard from "@/components/ArticleCard";
import { getUserProfile, getArticlesServer, User, ArticleSummary } from "@/lib/api";

interface Props {
  params: { username: string };
}

export default async function UserProfilePage({ params }: Props) {
  let user: User;
  let articles: ArticleSummary[] = [];

  try {
    user = await getUserProfile(params.username);
    const data = await getArticlesServer({ size: 50 });
    // Filter articles by this author on the client side since API may not support author filter
    articles = data.content.filter((a) => a.author.username === params.username);
  } catch {
    notFound();
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Profile header */}
      <div className="bg-white rounded-xl border border-gray-200 p-8 mb-8 text-center">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.username}
            className="w-24 h-24 rounded-full object-cover mx-auto mb-4 ring-4 ring-gray-100"
          />
        ) : (
          <div className="w-24 h-24 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-3xl font-bold mx-auto mb-4">
            {(user.nickname || user.username)[0].toUpperCase()}
          </div>
        )}
        <h1 className="text-2xl font-bold text-gray-900">
          {user.nickname || user.username}
        </h1>
        <p className="text-gray-500 text-sm mt-1">@{user.username}</p>
        {user.bio && (
          <p className="text-gray-600 mt-4 max-w-md mx-auto leading-relaxed">
            {user.bio}
          </p>
        )}
        <div className="flex items-center justify-center gap-6 mt-6 text-sm text-gray-500">
          <span>
            <strong className="text-gray-900">{user.articleCount ?? articles.length}</strong>{" "}
            articles
          </span>
          <span>
            Joined{" "}
            {new Date(user.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
            })}
          </span>
        </div>
      </div>

      {/* Articles */}
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Articles</h2>
      {articles.length === 0 ? (
        <p className="text-gray-500 py-8 text-center">No published articles yet.</p>
      ) : (
        <div className="grid gap-6">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
