package com.sarf.library.controller;

import com.sarf.library.dto.AuthResponse;
import com.sarf.library.dto.ChangePasswordRequest;
import com.sarf.library.dto.LoginRequest;
import com.sarf.library.dto.RegisterRequest;
import com.sarf.library.dto.UpdateProfileRequest;
import com.sarf.library.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not authenticated");
        }
        return ResponseEntity.ok(auth.getName());
    }

    @PutMapping("/me")
    public ResponseEntity<AuthResponse> updateProfile(Authentication auth,
                                                      @Valid @RequestBody UpdateProfileRequest request) {
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(null);
        }
        return ResponseEntity.ok(authService.updateProfile(auth.getName(), request));
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(Authentication auth,
                                                              @Valid @RequestBody ChangePasswordRequest request) {
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Not authenticated"));
        }
        authService.changePassword(auth.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated"));
    }
}