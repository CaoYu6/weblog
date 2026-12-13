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

import java.util.ArrayList;
import java.util.List;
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

        // 按空白切词，最多取前 5 个词参与匹配，避免超长查询拖慢数据库
        String[] terms = query.trim().split("\\s+");
        List<String> keywords = new ArrayList<>();
        for (String t : terms) {
            String word = t.trim();
            if (word.isEmpty()) continue;
            // 关键词中若含 \u0001 会破坏分隔，直接剔除这个控制字符
            word = word.replace("\u0001", "");
            if (word.isEmpty()) continue;
            keywords.add(word);
            if (keywords.size() >= 5) break;
        }
        if (keywords.isEmpty()) {
            return Page.empty(pageable);
        }

        // 原生 SQL 里用 string_to_array 接收关键词，
        // 比直接绑定 List 参数更稳妥（Hibernate 对数组类型支持不稳定）。
        // 用 \u0001 作为分隔符，避免与用户输入的普通字符冲突。
        String packed = String.join("\u0001", keywords);

        return articleRepository.searchByQuery(packed, pageable).map(this::toSummary);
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
