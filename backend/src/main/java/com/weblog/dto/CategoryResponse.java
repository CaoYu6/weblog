package com.weblog.dto;

public record CategoryResponse(
    Long id,
    String name,
    String slug,
    Long articleCount
) {}
