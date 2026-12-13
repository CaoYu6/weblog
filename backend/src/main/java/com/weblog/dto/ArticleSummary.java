package com.weblog.dto;

import java.time.Instant;
import java.util.Set;

public record ArticleSummary(
    Long id,
    String title,
    String slug,
    String excerpt,
    String coverImage,
    Instant publishedAt,
    UserResponse author,
    CategoryResponse category,
    Set<String> tags,
    Long commentCount
) {}
