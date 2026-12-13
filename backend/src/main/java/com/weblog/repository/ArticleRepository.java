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

    @Query(value = """
        SELECT * FROM articles 
        WHERE status = 'published' 
          AND published_at IS NOT NULL 
          AND search_vector @@ plainto_tsquery('english', :query)
        ORDER BY ts_rank(search_vector, plainto_tsquery('english', :query)) DESC, published_at DESC
        """,
        countQuery = """
        SELECT COUNT(*) FROM articles 
        WHERE status = 'published' 
          AND published_at IS NOT NULL 
          AND search_vector @@ plainto_tsquery('english', :query)
        """,
        nativeQuery = true)
    Page<Article> searchByQuery(@Param("query") String query, Pageable pageable);
}
