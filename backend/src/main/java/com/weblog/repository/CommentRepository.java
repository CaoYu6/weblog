package com.weblog.repository;

import com.weblog.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByArticleIdOrderByCreatedAtAsc(Long articleId);

    long countByArticleId(Long articleId);
}
