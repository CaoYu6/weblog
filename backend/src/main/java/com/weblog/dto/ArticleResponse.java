package com.weblog.dto;

import java.time.Instant;
import java.util.Set;

public record ArticleResponse(
    Long id,
    String title,
    String slug,
    String excerpt,
    String content,
    String coverImage,
    String status,
    Instant publishedAt,
    Instant createdAt,
    Instant updatedAt,
    UserResponse author,
    CategoryResponse category,
    Set<String> tags,
    Long commentCount
) {}
