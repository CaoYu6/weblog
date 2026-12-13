package com.weblog.repository;

import com.weblog.entity.Article;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ArticleRepository extends JpaRepository<Article, Long> {

    Optional<Article> findBySlug(String slug);

    boolean existsBySlug(String slug);

    @Query("SELECT a FROM Article a WHERE a.status = 'published' AND a.publishedAt IS NOT NULL ORDER BY a.publishedAt DESC")
    Page<Article> findPublished(Pageable pageable);

    @Query("SELECT a FROM Article a WHERE a.category.id = :categoryId AND a.status = 'published' AND a.publishedAt IS NOT NULL ORDER BY a.publishedAt DESC")
    Page<Article> findByCategoryIdAndPublished(@Param("categoryId") Long categoryId, Pageable pageable);

    @Query("SELECT a FROM Article a JOIN a.tags t WHERE t.slug = :tagSlug AND a.status = 'published' AND a.publishedAt IS NOT NULL ORDER BY a.publishedAt DESC")
    Page<Article> findByTagSlugAndPublished(@Param("tagSlug") String tagSlug, Pageable pageable);

    @Query("SELECT a FROM Article a WHERE a.status = :status AND a.publishedAt IS NOT NULL ORDER BY a.publishedAt DESC")
    Page<Article> findByStatusAndPublishedAtIsNotNull(@Param("status") String status, Pageable pageable);

    @Query("SELECT a FROM Article a WHERE a.author.username = :username AND a.status = 'published' AND a.publishedAt IS NOT NULL ORDER BY a.publishedAt DESC")
    Page<Article> findByAuthorUsernameAndPublished(@Param("username") String username, Pageable pageable);

    /**
     * 文章搜索：全文检索 + 模糊匹配双通道，支持多关键词（空格分隔）。
     *
     * 匹配规则（每个关键词都必须命中，可分别落在标题/正文/摘要中）：
     *   - 全文检索 search_vector @@ plainto_tsquery
     *   - 或 ILIKE %kw% 子串匹配，支持 "spri" 命中 "Spring"
     *
     * 排序：标题命中数多的优先 > 全文相关度 > 标题前缀命中 > 发布时间倒序
     */
    @Query(value = """
        SELECT a.* FROM articles a
        WHERE a.status = 'published'
          AND a.published_at IS NOT NULL
          AND (
            SELECT bool_and(
                     a.search_vector @@ plainto_tsquery('simple', kw)
                  OR a.title   ILIKE CONCAT('%', kw, '%') ESCAPE '\\'
                  OR a.content ILIKE CONCAT('%', kw, '%') ESCAPE '\\'
                  OR a.excerpt ILIKE CONCAT('%', kw, '%') ESCAPE '\\'
                 )
            FROM unnest(CAST(:keywords AS text[])) AS kw
          )
        ORDER BY
          -- 标题命中关键词的个数越多越靠前
          (
            SELECT COUNT(*)
            FROM unnest(CAST(:keywords AS text[])) AS kw
            WHERE a.title ILIKE CONCAT('%', kw, '%') ESCAPE '\\'
          ) DESC,
          -- 全文检索相关度
          ts_rank(a.search_vector, plainto_tsquery('simple', array_to_string(CAST(:keywords AS text[]), ' '))) DESC,
          a.published_at DESC
        """,
        countQuery = """
        SELECT COUNT(*) FROM articles a
        WHERE a.status = 'published'
          AND a.published_at IS NOT NULL
          AND (
            SELECT bool_and(
                     a.search_vector @@ plainto_tsquery('simple', kw)
                  OR a.title   ILIKE CONCAT('%', kw, '%') ESCAPE '\\'
                  OR a.content ILIKE CONCAT('%', kw, '%') ESCAPE '\\'
                  OR a.excerpt ILIKE CONCAT('%', kw, '%') ESCAPE '\\'
                 )
            FROM unnest(CAST(:keywords AS text[])) AS kw
          )
        """,
        nativeQuery = true)
    Page<Article> searchByQuery(@Param("keywords") List<String> keywords, Pageable pageable);
}
