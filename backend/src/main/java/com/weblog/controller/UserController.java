package com.weblog.controller;

import com.weblog.dto.UserResponse;
import com.weblog.dto.UserUpdateRequest;
import com.weblog.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public UserResponse getCurrentUser(Authentication authentication) {
        return userService.getCurrentUser(authentication.getName());
    }

    @PutMapping("/me")
    public UserResponse updateProfile(Authentication authentication, @RequestBody UserUpdateRequest request) {
        return userService.updateProfile(authentication.getName(), request);
    }

    @GetMapping("/{username}")
    public UserResponse getPublicProfile(@PathVariable String username) {
        return userService.getPublicProfile(username);
    }
}
