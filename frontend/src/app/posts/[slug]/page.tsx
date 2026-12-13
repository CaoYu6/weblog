import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CommentSection from "@/components/CommentSection";
import { getArticleServer, Article } from "@/lib/api";

interface Props {
  params: { slug: string };
}

export default async function PostPage({ params }: Props) {
  let article: Article;
  try {
    article = await getArticleServer(params.slug);
  } catch {
    notFound();
  }

  return (
    <article className="max-w-3xl mx-auto">
      {/* Cover image */}
      {article.coverImage && (
        <img
          src={article.coverImage}
          alt={article.title}
          className="w-full h-64 sm:h-80 object-cover rounded-xl mb-8"
        />
      )}

      {/* Header */}
      <header className="mb-8">
        {/* Category & date */}
        <div className="flex items-center gap-3 mb-4 text-sm">
          {article.category && (
            <Link
              href={`/?category=${article.category.slug}`}
              className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-medium hover:bg-blue-100 transition-colors"
            >
              {article.category.name}
            </Link>
          )}
          {article.publishedAt && (
            <time className="text-gray-400">
              {new Date(article.publishedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </time>
          )}
        </div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 leading-tight mb-4">
          {article.title}
        </h1>

        {/* Author */}
        <div className="flex items-center gap-3">
          <Link
            href={`/users/${article.author.username}`}
            className="flex items-center gap-2 group"
          >
            {article.author.avatarUrl ? (
              <img
                src={article.author.avatarUrl}
                alt=""
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                {(article.author.nickname || article.author.username)[0].toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors">
                {article.author.nickname || article.author.username}
              </p>
              <p className="text-xs text-gray-400">Author</p>
            </div>
          </Link>
        </div>
      </header>

      {/* Tags */}
      {article.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          {article.tags.map((tag) => (
            <Link
              key={tag}
              href={`/?tag=${encodeURIComponent(tag)}`}
              className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm hover:bg-gray-200 transition-colors"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="prose max-w-none">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {article.content}
        </ReactMarkdown>
      </div>

      {/* Comments */}
      <CommentSection slug={params.slug} />
    </article>
  );
}
