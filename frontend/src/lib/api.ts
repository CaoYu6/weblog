// 浏览器端使用对外的公网地址；服务端（RSC）在 Docker 容器内必须走内部网络地址。
// API_URL_INTERNAL 只在服务端可见，不会打进客户端 bundle。
const BROWSER_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";
const SERVER_API_URL =
  process.env.API_URL_INTERNAL || BROWSER_API_URL;

const isServer = typeof window === "undefined";
const API_URL = isServer ? SERVER_API_URL : BROWSER_API_URL;

// ─── Types ───────────────────────────────────────────────────────────────────

export interface User {
  id: number;
  username: string;
  nickname: string | null;
  bio: string | null;
  avatarUrl: string | null;
  role: string;
  createdAt: string;
  articleCount?: number;
}

export interface ArticleSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  publishedAt: string | null;
  author: User;
  category: { id: number; name: string; slug: string; articleCount: number } | null;
  tags: string[];
  commentCount: number;
}

export interface Article extends ArticleSummary {
  content: string;
  status: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  articleCount: number;
}

export interface Comment {
  id: number;
  content: string;
  createdAt: string;
  user: User;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface TokenResponse {
  token: string;
  user: User;
}

// ─── Auth helpers ────────────────────────────────────────────────────────────

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function setToken(token: string) {
  localStorage.setItem("token", token);
}

export function removeToken() {
  localStorage.removeItem("token");
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

// ─── Fetch wrapper with auth ─────────────────────────────────────────────────

async function fetchApi(path: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? getToken() : null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || "API error");
  }

  if (res.status === 204) return null;
  return res.json();
}

// Server-side fetch (no auth, with revalidation)
export async function fetchApiServer(
  path: string,
  options: RequestInit & { next?: NextFetchRequestConfig } = {}
) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(options.headers as Record<string, string>),
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || "API error");
  }

  if (res.status === 204) return null;
  return res.json();
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export const login = (email: string, password: string) =>
  fetchApi("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }) as Promise<TokenResponse>;

export const register = (data: {
  username: string;
  email: string;
  password: string;
  nickname?: string;
}) =>
  fetchApi("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  }) as Promise<TokenResponse>;

export const getMe = () => fetchApi("/users/me") as Promise<User>;

export const updateMe = (data: {
  nickname?: string;
  bio?: string;
  avatarUrl?: string;
}) =>
  fetchApi("/users/me", {
    method: "PUT",
    body: JSON.stringify(data),
  }) as Promise<User>;

export const getUserProfile = (username: string) =>
  fetchApi(`/users/${username}`) as Promise<User>;

// 服务端渲染用：首页侧边栏需要展示博主资料，且对所有访客可见
// 博主资料会被频繁修改（头像/昵称/简介），因此不做 ISR 缓存，
// 保证保存后刷新首页立刻看到新内容。
export const getUserProfileServer = (username: string) =>
  fetchApiServer(`/users/${username}`, {
    cache: "no-store",
  }) as Promise<User>;

// ─── Articles ────────────────────────────────────────────────────────────────

export const getArticles = (
  params: { page?: number; size?: number; category?: string; tag?: string } = {}
) => {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set("page", String(params.page));
  if (params.size !== undefined) qs.set("size", String(params.size));
  if (params.category) qs.set("category", params.category);
  if (params.tag) qs.set("tag", params.tag);
  return fetchApi(`/articles?${qs}`) as Promise<Page<ArticleSummary>>;
};

export const getArticlesServer = (
  params: { page?: number; size?: number; category?: string; tag?: string } = {}
) => {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set("page", String(params.page));
  if (params.size !== undefined) qs.set("size", String(params.size));
  if (params.category) qs.set("category", params.category);
  if (params.tag) qs.set("tag", params.tag);
  return fetchApiServer(`/articles?${qs}`, {
    next: { revalidate: 10 },
  }) as Promise<Page<ArticleSummary>>;
};

export const getArticle = (slug: string) =>
  fetchApi(`/articles/${slug}`) as Promise<Article>;

export const getArticleServer = (slug: string) =>
  fetchApiServer(`/articles/${slug}`, {
    next: { revalidate: 10 },
  }) as Promise<Article>;

export const createArticle = (data: {
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  coverImage?: string;
  categoryId?: number;
  tags?: string[];
  status?: string;
}) =>
  fetchApi("/articles", {
    method: "POST",
    body: JSON.stringify(data),
  }) as Promise<Article>;

export const updateArticle = (
  slug: string,
  data: {
    title?: string;
    slug?: string;
    content?: string;
    excerpt?: string;
    coverImage?: string;
    categoryId?: number;
    tags?: string[];
    status?: string;
  }
) =>
  fetchApi(`/articles/${slug}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }) as Promise<Article>;

export const deleteArticle = (slug: string) =>
  fetchApi(`/articles/${slug}`, { method: "DELETE" });

// ─── Categories ──────────────────────────────────────────────────────────────

export const getCategories = () =>
  fetchApi("/categories") as Promise<Category[]>;

export const getCategoriesServer = () =>
  fetchApiServer("/categories", {
    next: { revalidate: 10 },
  }) as Promise<Category[]>;

export const createCategory = (data: { name: string; slug: string }) =>
  fetchApi("/categories", {
    method: "POST",
    body: JSON.stringify(data),
  }) as Promise<Category>;

export const updateCategory = (
  id: number,
  data: { name: string; slug: string }
) =>
  fetchApi(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }) as Promise<Category>;

export const deleteCategory = (id: number) =>
  fetchApi(`/categories/${id}`, { method: "DELETE" });

// ─── Comments ────────────────────────────────────────────────────────────────

export const getComments = (slug: string) =>
  fetchApi(`/articles/${slug}/comments`) as Promise<Comment[]>;

export const createComment = (slug: string, content: string) =>
  fetchApi(`/articles/${slug}/comments`, {
    method: "POST",
    body: JSON.stringify({ content }),
  }) as Promise<Comment>;

export const deleteComment = (id: number) =>
  fetchApi(`/comments/${id}`, { method: "DELETE" });

// ─── Search ──────────────────────────────────────────────────────────────────

export const searchArticles = (q: string, page = 0, size = 20) =>
  fetchApi(
    `/search?q=${encodeURIComponent(q)}&page=${page}&size=${size}`
  ) as Promise<Page<ArticleSummary>>;

// ─── Upload ──────────────────────────────────────────────────────────────────

export async function uploadFile(file: File): Promise<string> {
  const token = getToken();
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) throw new Error("Upload failed");
  const data = await res.json();
  // 后端返回相对路径 /uploads/xxx。
  // - 生产环境 API_URL 是相对路径 /api（同源），直接用 /uploads/xxx 即可，
  //   Nginx 会把 /uploads/ 反代到后端。
  // - 本地开发 API_URL 是绝对地址 http://localhost:8080/api，需要补全 origin。
  const url: string = data.url;
  if (url.startsWith("http")) return url;
  if (!API_URL.startsWith("http")) return url;
  const origin = API_URL.replace(/\/api\/?$/, "");
  return `${origin}${url}`;
}

