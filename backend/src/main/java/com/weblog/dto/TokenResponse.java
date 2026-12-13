package com.weblog.dto;

public record TokenResponse(
    String token,
    UserResponse user
) {}
