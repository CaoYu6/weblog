export default function Footer() {
  return (
    <footer className="border-t border-gray-200 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
        <p>
          &copy; {new Date().getFullYear()} caoyu 的个人空间 · 东隅已逝，桑榆非晚
        </p>
        <div className="flex gap-4">
          <a href="/" className="hover:text-gray-900 transition-colors">
            首页
          </a>
          <a href="/users/caoyu" className="hover:text-gray-900 transition-colors">
            关于我
          </a>
        </div>
      </div>
    </footer>
  );
}