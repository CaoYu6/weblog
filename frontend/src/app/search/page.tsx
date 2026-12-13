"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import ArticleCard from "@/components/ArticleCard";
import Pagination from "@/components/Pagination";
import { searchArticles, ArticleSummary, Page } from "@/lib/api";

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const page = Number(searchParams.get("page")) || 0;

  const [inputValue, setInputValue] = useState(query);
  const [results, setResults] = useState<ArticleSummary[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (query) {
      setLoading(true);
      setSearched(true);
      searchArticles(query, page)
        .then((data: Page<ArticleSummary>) => {
          setResults(data.content);
          setTotalPages(data.totalPages);
        })
        .catch(() => {
          setResults([]);
          setTotalPages(0);
        })
        .finally(() => setLoading(false));
    }
  }, [query, page]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (inputValue.trim()) {
      router.push(`/search?q=${encodeURIComponent(inputValue.trim())}`);
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Search</h1>

      {/* Search input */}
      <form onSubmit={handleSearch} className="mb-8">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search articles by title, content, or tags..."
            className="flex-1 px-4 py-3 text-base border border-gray-200 rounded-lg focus:border-blue-300 focus:ring-2 focus:ring-blue-100 outline-none"
            autoFocus
          />
          <button
            type="submit"
            className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Search
          </button>
        </div>
      </form>

      {/* Results */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-white rounded-xl border border-gray-200 p-5">
              <div className="h-6 w-3/4 bg-gray-200 rounded mb-3" />
              <div className="h-4 w-full bg-gray-100 rounded mb-2" />
              <div className="h-4 w-2/3 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : searched && results.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500 text-lg">
            No results found for &quot;{query}&quot;
          </p>
          <p className="text-gray-400 text-sm mt-2">
            Try different keywords or check your spelling.
          </p>
        </div>
      ) : (
        <>
          {query && !loading && (
            <p className="text-sm text-gray-500 mb-4">
              Found {results.length} result{results.length !== 1 ? "s" : ""} for
              &quot;{query}&quot;
            </p>
          )}
          <div className="grid gap-6">
            {results.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
          {totalPages > 1 && (
            <Pagination currentPage={page} totalPages={totalPages} basePath="/search" />
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto animate-pulse">
          <div className="h-10 w-48 bg-gray-200 rounded mb-6" />
          <div className="h-14 bg-gray-100 rounded-lg mb-8" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
