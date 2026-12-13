package com.weblog.service;

import com.weblog.dto.CommentRequest;
import com.weblog.dto.CommentResponse;
import com.weblog.dto.UserResponse;
import com.weblog.entity.Article;
import com.weblog.entity.Comment;
import com.weblog.entity.User;
import com.weblog.repository.ArticleRepository;
import com.weblog.repository.CommentRepository;
import com.weblog.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CommentService {

    private final CommentRepository commentRepository;
    private final ArticleRepository articleRepository;
    private final UserRepository userRepository;

    public List<CommentResponse> getCommentsByArticleSlug(String articleSlug) {
        Article article = articleRepository.findBySlug(articleSlug)
                .orElseThrow(() -> new IllegalArgumentException("Article not found: " + articleSlug));

        return commentRepository.findByArticleIdOrderByCreatedAtAsc(article.getId()).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public CommentResponse create(String articleSlug, CommentRequest request, String username) {
        Article article = articleRepository.findBySlug(articleSlug)
                .orElseThrow(() -> new IllegalArgumentException("Article not found: " + articleSlug));

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        Comment comment = Comment.builder()
                .article(article)
                .user(user)
                .content(request.content())
                .build();

        comment = commentRepository.save(comment);
        return toResponse(comment);
    }

    @Transactional
    public void delete(Long commentId, String username, boolean isAdmin) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new IllegalArgumentException("Comment not found with id: " + commentId));

        boolean isOwner = comment.getUser().getUsername().equals(username);
        if (!isOwner && !isAdmin) {
            throw new IllegalStateException("You can only delete your own comments");
        }

        commentRepository.delete(comment);
    }

    private CommentResponse toResponse(Comment comment) {
        User user = comment.getUser();
        UserResponse userResponse = new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getNickname(),
                user.getBio(),
                user.getAvatarUrl(),
                user.getRole(),
                user.getCreatedAt(),
                null
        );
        return new CommentResponse(
                comment.getId(),
                comment.getContent(),
                comment.getCreatedAt(),
                userResponse
        );
    }
}
