package com.sarf.library.service;

import com.sarf.library.dto.WishlistResponse;
import com.sarf.library.entity.Book;
import com.sarf.library.entity.User;
import com.sarf.library.entity.Wishlist;
import com.sarf.library.repository.BookRepository;
import com.sarf.library.repository.UserRepository;
import com.sarf.library.repository.WishlistRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final UserRepository userRepository;
    private final BookRepository bookRepository;

    public WishlistService(WishlistRepository wishlistRepository,
                           UserRepository userRepository,
                           BookRepository bookRepository) {
        this.wishlistRepository = wishlistRepository;
        this.userRepository = userRepository;
        this.bookRepository = bookRepository;
    }

    @Transactional
    public WishlistResponse add(String userEmail, Long bookId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Book not found"));

        if (wishlistRepository.existsByUserIdAndBookId(user.getId(), bookId)) {
            throw new RuntimeException("Book already in wishlist");
        }

        Wishlist w = Wishlist.builder()
                .user(user)
                .book(book)
                .build();

        return toResponse(wishlistRepository.save(w));
    }

    @Transactional
    public void remove(String userEmail, Long bookId) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Wishlist w = wishlistRepository.findByUserIdAndBookId(user.getId(), bookId)
                .orElseThrow(() -> new RuntimeException("Wishlist entry not found"));

        wishlistRepository.delete(w);
    }

    @Transactional(readOnly = true)
    public List<WishlistResponse> myWishlist(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return wishlistRepository.findByUserIdOrderByAddedAtDesc(user.getId())
                .stream().map(this::toResponse).toList();
    }

    private WishlistResponse toResponse(Wishlist w) {
        Book b = w.getBook();
        return WishlistResponse.builder()
                .id(w.getId())
                .bookId(b.getId())
                .bookTitle(b.getTitle())
                .bookAuthor(b.getAuthor())
                .bookCategory(b.getCategory())
                .bookCoverUrl(b.getCoverUrl())
                .availableQty(b.getAvailableQty())
                .addedAt(w.getAddedAt())
                .build();
    }
}