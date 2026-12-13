package com.weblog.dto;

import java.time.Instant;

public record UserResponse(
    Long id,
    String username,
    String nickname,
    String bio,
    String avatarUrl,
    String role,
    Instant createdAt,
    Long articleCount
) {}
