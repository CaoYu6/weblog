package com.weblog.service;

import com.weblog.dto.ArticleSummary;
import com.weblog.dto.CategoryResponse;
import com.weblog.dto.UserResponse;
import com.weblog.entity.Article;
import com.weblog.entity.Category;
import com.weblog.entity.Tag;
import com.weblog.entity.User;
import com.weblog.repository.ArticleRepository;
import com.weblog.repository.CommentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SearchService {

    private final ArticleRepository articleRepository;
    private final CommentRepository commentRepository;

    public Page<ArticleSummary> search(String query, Pageable pageable) {
        if (query == null || query.isBlank()) {
            return Page.empty(pageable);
        }

        // ILIKE 中的 % 和 _ 是通配符，用户输入它们会造成意外匹配。
        // 这里转义为字面量，避免搜 "100%" 或 "user_name" 时行为异常。
        String keyword = query.trim()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");

        return articleRepository.searchByQuery(keyword, pageable).map(this::toSummary);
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
