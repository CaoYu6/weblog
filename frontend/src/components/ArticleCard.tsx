import Link from "next/link";
import { ArticleSummary } from "@/lib/api";

interface Props {
  article: ArticleSummary;
}

export default function ArticleCard({ article }: Props) {
  return (
    <article className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow duration-300">
      {/* Cover image */}
      {article.coverImage && (
        <Link href={`/posts/${article.slug}`} className="block overflow-hidden">
          <img
            src={article.coverImage}
            alt={article.title}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>
      )}

      <div className="p-5">
        {/* Category & date row */}
        <div className="flex items-center gap-3 mb-3 text-xs">
          {article.category && (
            <Link
              href={`/?category=${article.category.slug}`}
              className="bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full font-medium hover:bg-blue-100 transition-colors"
            >
              {article.category.name}
            </Link>
          )}
          {article.publishedAt && (
            <time className="text-gray-400">
              {new Date(article.publishedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </time>
          )}
        </div>

        {/* Title */}
        <Link href={`/posts/${article.slug}`}>
          <h2 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 mb-2">
            {article.title}
          </h2>
        </Link>

        {/* Excerpt */}
        {article.excerpt && (
          <p className="text-gray-600 text-sm leading-relaxed line-clamp-3 mb-4">
            {article.excerpt}
          </p>
        )}

        {/* Footer: author, tags, comments */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <Link
            href={`/users/${article.author.username}`}
            className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-900 transition-colors"
          >
            {article.author.avatarUrl ? (
              <img
                src={article.author.avatarUrl}
                alt=""
                className="w-5 h-5 rounded-full object-cover"
              />
            ) : (
              <div className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-500">
                {(article.author.nickname || article.author.username)[0].toUpperCase()}
              </div>
            )}
            <span>{article.author.nickname || article.author.username}</span>
          </Link>

          <div className="flex items-center gap-3 text-xs text-gray-400">
            {article.tags.length > 0 && (
              <div className="flex gap-1">
                {article.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-500"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
            {article.commentCount > 0 && (
              <span className="flex items-center gap-1">
                💬 {article.commentCount}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
