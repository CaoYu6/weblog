package com.weblog.repository;

import com.weblog.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    @Query("SELECT COUNT(a) FROM Article a WHERE a.author.id = :userId AND a.status = 'published'")
    long countPublishedArticlesByUserId(@Param("userId") Long userId);
}
