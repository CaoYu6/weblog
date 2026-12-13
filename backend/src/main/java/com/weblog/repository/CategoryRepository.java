package com.weblog.repository;

import com.weblog.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsByName(String name);

    @Query("""
        SELECT c.id as id, c.name as name, c.slug as slug, COUNT(a.id) as articleCount
        FROM Category c
        LEFT JOIN Article a ON a.category = c AND a.status = 'published' AND a.publishedAt IS NOT NULL
        GROUP BY c.id, c.name, c.slug
        ORDER BY c.name
        """)
    List<CategoryWithCountProjection> findAllWithArticleCount();

    interface CategoryWithCountProjection {
        Long getId();
        String getName();
        String getSlug();
        Long getArticleCount();
    }
}
