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
     * 文章搜索：全文检索 + 模糊匹配双通道。
     *
     * 1. 全文检索（search_vector @@ plainto_tsquery）：按词干匹配，命中相关度高
     * 2. 模糊匹配（ILIKE %query%）：支持子串与前缀，例如输入 "spri" 也能命中 "Spring"
     *
     * 两者用 OR 合并，排序时优先全文命中，其次模糊命中，最后按时间倒序。
     * 标题命中的权重高于正文。
     */
    @Query(value = """
        SELECT * FROM articles
        WHERE status = 'published'
          AND published_at IS NOT NULL
          AND (
                search_vector @@ plainto_tsquery('simple', :query)
             OR title   ILIKE CONCAT('%', :query, '%') ESCAPE '\\'
             OR content ILIKE CONCAT('%', :query, '%') ESCAPE '\\'
             OR excerpt ILIKE CONCAT('%', :query, '%') ESCAPE '\\'
          )
        ORDER BY
          -- 标题直接命中优先
          (CASE WHEN title ILIKE CONCAT('%', :query, '%') ESCAPE '\\' THEN 0 ELSE 1 END),
          -- 全文检索相关度
          ts_rank(search_vector, plainto_tsquery('simple', :query)) DESC,
          -- 标题以查询词开头的最优先
          (CASE WHEN title ILIKE CONCAT(:query, '%') ESCAPE '\\' THEN 0 ELSE 1 END),
          published_at DESC
        """,
        countQuery = """
        SELECT COUNT(*) FROM articles
        WHERE status = 'published'
          AND published_at IS NOT NULL
          AND (
                search_vector @@ plainto_tsquery('simple', :query)
             OR title   ILIKE CONCAT('%', :query, '%') ESCAPE '\\'
             OR content ILIKE CONCAT('%', :query, '%') ESCAPE '\\'
             OR excerpt ILIKE CONCAT('%', :query, '%') ESCAPE '\\'
          )
        """,
        nativeQuery = true)
    Page<Article> searchByQuery(@Param("query") String query, Pageable pageable);
}
