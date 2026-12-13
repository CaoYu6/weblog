package com.weblog.dto;

import jakarta.validation.constraints.NotBlank;

import java.util.Set;

public record ArticleRequest(
    @NotBlank(message = "Title is required")
    String title,

    @NotBlank(message = "Slug is required")
    String slug,

    String excerpt,

    @NotBlank(message = "Content is required")
    String content,

    String coverImage,

    String status,

    Long categoryId,

    Set<String> tags
) {}
