package com.weblog.service;

import com.weblog.dto.UserResponse;
import com.weblog.dto.UserUpdateRequest;
import com.weblog.entity.User;
import com.weblog.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;

    public UserResponse getCurrentUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        long articleCount = userRepository.countPublishedArticlesByUserId(user.getId());
        return toUserResponse(user, articleCount);
    }

    public UserResponse getPublicProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        long articleCount = userRepository.countPublishedArticlesByUserId(user.getId());
        return toUserResponse(user, articleCount);
    }

    @Transactional
    public UserResponse updateProfile(String username, UserUpdateRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        if (request.nickname() != null) {
            user.setNickname(request.nickname());
        }
        if (request.bio() != null) {
            user.setBio(request.bio());
        }
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl());
        }

        user = userRepository.save(user);
        long articleCount = userRepository.countPublishedArticlesByUserId(user.getId());
        return toUserResponse(user, articleCount);
    }

    public User findUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
    }

    private UserResponse toUserResponse(User user, Long articleCount) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getNickname(),
                user.getBio(),
                user.getAvatarUrl(),
                user.getRole(),
                user.getCreatedAt(),
                articleCount
        );
    }
}
