package com.sarf.library.controller;

import com.sarf.library.dto.WishlistResponse;
import com.sarf.library.service.WishlistService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public ResponseEntity<List<WishlistResponse>> myWishlist(Authentication auth) {
        return ResponseEntity.ok(wishlistService.myWishlist(auth.getName()));
    }

    @PostMapping("/{bookId}")
    public ResponseEntity<WishlistResponse> add(Authentication auth, @PathVariable Long bookId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(wishlistService.add(auth.getName(), bookId));
    }

    @DeleteMapping("/{bookId}")
    public ResponseEntity<Void> remove(Authentication auth, @PathVariable Long bookId) {
        wishlistService.remove(auth.getName(), bookId);
        return ResponseEntity.noContent().build();
    }
}