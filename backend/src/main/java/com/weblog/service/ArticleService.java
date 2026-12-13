package com.weblog.service;

import com.weblog.dto.*;
import com.weblog.entity.Article;
import com.weblog.entity.Category;
import com.weblog.entity.Tag;
import com.weblog.entity.User;
import com.weblog.repository.ArticleRepository;
import com.weblog.repository.CategoryRepository;
import com.weblog.repository.CommentRepository;
import com.weblog.repository.TagRepository;
import com.weblog.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ArticleService {

    private final ArticleRepository articleRepository;
    private final TagRepository tagRepository;
    private final CategoryRepository categoryRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    public Page<ArticleSummary> getPublishedArticles(Pageable pageable, String categorySlug, String tagSlug) {
        Page<Article> articles;

        if (categorySlug != null && !categorySlug.isBlank()) {
            Category category = categoryRepository.findBySlug(categorySlug)
                    .orElseThrow(() -> new IllegalArgumentException("Category not found: " + categorySlug));
            articles = articleRepository.findByCategoryIdAndPublished(category.getId(), pageable);
        } else if (tagSlug != null && !tagSlug.isBlank()) {
            articles = articleRepository.findByTagSlugAndPublished(tagSlug, pageable);
        } else {
            articles = articleRepository.findPublished(pageable);
        }

        return articles.map(this::toSummary);
    }

    public Page<ArticleSummary> getArticlesByStatus(String status, Pageable pageable) {
        return articleRepository.findByStatusAndPublishedAtIsNotNull(status, pageable).map(this::toSummary);
    }

    public Page<ArticleSummary> getArticlesByAuthor(String username, Pageable pageable) {
        return articleRepository.findByAuthorUsernameAndPublished(username, pageable).map(this::toSummary);
    }

    public ArticleResponse getBySlug(String slug) {
        Article article = articleRepository.findBySlug(slug)
                .orElseThrow(() -> new IllegalArgumentException("Article not found: " + slug));
        long commentCount = commentRepository.countByArticleId(article.getId());
        return toResponse(article, commentCount);
    }

    @Transactional
    public ArticleResponse create(ArticleRequest request, String authorUsername) {
        if (articleRepository.existsBySlug(request.slug())) {
            throw new IllegalArgumentException("Slug already exists: " + request.slug());
        }

        User author = userRepository.findByUsername(authorUsername)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + authorUsername));

        Category category = null;
        if (request.categoryId() != null) {
            category = categoryRepository.findById(request.categoryId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found"));
        }

        String status = request.status() != null ? request.status() : "draft";
        Instant publishedAt = "published".equals(status) ? Instant.now() : null;

        Article article = Article.builder()
                .title(request.title())
                .slug(request.slug())
                .excerpt(request.excerpt())
                .content(request.content())
                .coverImage(request.coverImage())
                .status(status)
                .publishedAt(publishedAt)
                .author(author)
                .category(category)
                .tags(resolveTags(request.tags()))
                .build();

        article = articleRepository.save(article);
        return toResponse(article, 0L);
    }

    @Transactional
    public ArticleResponse update(String slug, ArticleRequest request) {
        Article article = articleRepository.findBySlug(slug)
                .orElseThrow(() -> new IllegalArgumentException("Article not found: " + slug));

        // Check slug uniqueness if changed
        if (!article.getSlug().equals(request.slug()) && articleRepository.existsBySlug(request.slug())) {
            throw new IllegalArgumentException("Slug already exists: " + request.slug());
        }

        article.setTitle(request.title());
        article.setSlug(request.slug());
        article.setExcerpt(request.excerpt());
        article.setContent(request.content());
        article.setCoverImage(request.coverImage());

        if (request.categoryId() != null) {
            Category category = categoryRepository.findById(request.categoryId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found"));
            article.setCategory(category);
        }

        String oldStatus = article.getStatus();
        String newStatus = request.status() != null ? request.status() : oldStatus;
        article.setStatus(newStatus);

        // Set publishedAt when transitioning from draft to published
        if ("draft".equals(oldStatus) && "published".equals(newStatus) && article.getPublishedAt() == null) {
            article.setPublishedAt(Instant.now());
        }

        article.setTags(resolveTags(request.tags()));

        article = articleRepository.save(article);
        long commentCount = commentRepository.countByArticleId(article.getId());
        return toResponse(article, commentCount);
    }

    @Transactional
    public void delete(String slug) {
        Article article = articleRepository.findBySlug(slug)
                .orElseThrow(() -> new IllegalArgumentException("Article not found: " + slug));
        articleRepository.delete(article);
    }

    private Set<Tag> resolveTags(Set<String> tagSlugs) {
        if (tagSlugs == null || tagSlugs.isEmpty()) {
            return new HashSet<>();
        }
        return tagSlugs.stream()
                .map(s -> tagRepository.findBySlug(s)
                        .orElseGet(() -> tagRepository.save(Tag.builder().name(s).slug(s).build())))
                .collect(Collectors.toSet());
    }

    private ArticleResponse toResponse(Article a, long commentCount) {
        return new ArticleResponse(
                a.getId(),
                a.getTitle(),
                a.getSlug(),
                a.getExcerpt(),
                a.getContent(),
                a.getCoverImage(),
                a.getStatus(),
                a.getPublishedAt(),
                a.getCreatedAt(),
                a.getUpdatedAt(),
                toUserResponse(a.getAuthor()),
                toCategoryResponse(a.getCategory()),
                a.getTags().stream().map(Tag::getSlug).collect(Collectors.toSet()),
                commentCount
        );
    }

    private ArticleSummary toSummary(Article a) {
        long commentCount = commentRepository.countByArticleId(a.getId());
        return new ArticleSummary(
                a.getId(),
                a.getTitle(),
                a.getSlug(),
                a.getExcerpt(),
                a.getCoverImage(),
                a.getPublishedAt(),
                toUserResponse(a.getAuthor()),
                toCategoryResponse(a.getCategory()),
                a.getTags().stream().map(Tag::getSlug).collect(Collectors.toSet()),
                commentCount
        );
    }

    private UserResponse toUserResponse(User user) {
        if (user == null) return null;
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getNickname(),
                user.getBio(),
                user.getAvatarUrl(),
                user.getRole(),
                user.getCreatedAt(),
                null
        );
    }

    private CategoryResponse toCategoryResponse(Category category) {
        if (category == null) return null;
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                null
        );
    }
}
