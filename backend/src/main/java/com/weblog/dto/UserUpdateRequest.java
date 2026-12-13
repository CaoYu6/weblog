package com.weblog.dto;

public record UserUpdateRequest(
    String nickname,
    String bio,
    String avatarUrl
) {}
