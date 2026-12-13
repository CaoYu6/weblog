-- 搜索增强：支持模糊匹配（子串/前缀）

-- 1. 启用 pg_trgm 扩展，为 ILIKE 子串查询提供 GIN 索引加速
--    没有索引时 ILIKE '%xxx%' 会全表扫描，数据量大后很慢
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. 全文检索改用 'simple' 配置
--    'english' 会做英文词干还原（running -> run），但对中文几乎无效，
--    且会把中文整段当一个 token。'simple' 只做分词，不还原词干，
--    配合下面的 ILIKE 模糊匹配，整体召回更好。
CREATE OR REPLACE FUNCTION update_search_vector() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('simple', coalesce(NEW.title, '')),   'A') ||
        setweight(to_tsvector('simple', coalesce(NEW.content, '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. 重建已有文章的 search_vector
UPDATE articles
SET search_vector =
        setweight(to_tsvector('simple', coalesce(title, '')),   'A') ||
        setweight(to_tsvector('simple', coalesce(content, '')), 'B');

-- 4. 为模糊匹配添加 trigram 索引
CREATE INDEX IF NOT EXISTS idx_articles_title_trgm
    ON articles USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_articles_content_trgm
    ON articles USING GIN (content gin_trgm_ops);