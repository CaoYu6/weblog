package com.weblog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
    @NotBlank(message = "Category name is required")
    @Size(max = 50, message = "Category name must be at most 50 characters")
    String name,

    @NotBlank(message = "Category slug is required")
    @Size(max = 50, message = "Category slug must be at most 50 characters")
    String slug
) {}
