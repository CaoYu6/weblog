package com.weblog.dto;

import java.time.Instant;

public record CommentResponse(
    Long id,
    String content,
    Instant createdAt,
    UserResponse user
) {}
