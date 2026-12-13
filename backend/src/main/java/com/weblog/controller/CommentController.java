package com.weblog.controller;

import com.weblog.dto.CommentRequest;
import com.weblog.dto.CommentResponse;
import com.weblog.service.CommentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class CommentController {

    private final CommentService commentService;

    @GetMapping("/api/articles/{slug}/comments")
    public List<CommentResponse> listComments(@PathVariable String slug) {
        return commentService.getCommentsByArticleSlug(slug);
    }

    @PostMapping("/api/articles/{slug}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse createComment(
            @PathVariable String slug,
            @Valid @RequestBody CommentRequest request,
            Authentication authentication) {
        return commentService.create(slug, request, authentication.getName());
    }

    @DeleteMapping("/api/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@PathVariable Long id, Authentication authentication) {
        boolean isAdmin = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> a.equals("ROLE_ADMIN"));
        commentService.delete(id, authentication.getName(), isAdmin);
    }
}
