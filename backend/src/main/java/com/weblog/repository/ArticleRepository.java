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
     * 关键词以 \u0001 分隔从调用方传入，SQL 内用 string_to_array 还原为数组。
     * 每个关键词都必须命中，可分别落在标题/正文/摘要中。
     */
    @Query(value = """
        WITH kw AS (
          SELECT unnest(string_to_array(CAST(:packed AS text), chr(1))) AS k
        ),
        matched AS (
          SELECT a.*,
                 (SELECT COUNT(*) FROM kw
                   WHERE a.title ILIKE CONCAT('%', kw.k, '%')) AS title_hits
          FROM articles a
          WHERE a.status = 'published'
            AND a.published_at IS NOT NULL
            AND NOT EXISTS (
              SELECT 1 FROM kw
              WHERE NOT (
                    a.title   ILIKE CONCAT('%', kw.k, '%')
                 OR a.content ILIKE CONCAT('%', kw.k, '%')
                 OR COALESCE(a.excerpt, '') ILIKE CONCAT('%', kw.k, '%')
                 OR a.search_vector @@ plainto_tsquery('simple', kw.k)
              )
            )
        )
        SELECT * FROM matched
        ORDER BY title_hits DESC, published_at DESC
        """,
        countQuery = """
        WITH kw AS (
          SELECT unnest(string_to_array(CAST(:packed AS text), chr(1))) AS k
        )
        SELECT COUNT(*) FROM articles a
        WHERE a.status = 'published'
          AND a.published_at IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM kw
            WHERE NOT (
                  a.title   ILIKE CONCAT('%', kw.k, '%')
               OR a.content ILIKE CONCAT('%', kw.k, '%')
               OR COALESCE(a.excerpt, '') ILIKE CONCAT('%', kw.k, '%')
               OR a.search_vector @@ plainto_tsquery('simple', kw.k)
            )
          )
        """,
        nativeQuery = true)
    Page<Article> searchByQuery(@Param("packed") String packed, Pageable pageable);
}
