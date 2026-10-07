package com.sarf.library.service;

import com.sarf.library.dto.BorrowRequest;
import com.sarf.library.dto.BorrowResponse;
import com.sarf.library.entity.Book;
import com.sarf.library.entity.Borrow;
import com.sarf.library.entity.User;
import com.sarf.library.enums.BorrowStatus;
import com.sarf.library.repository.BookRepository;
import com.sarf.library.repository.BorrowRepository;
import com.sarf.library.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class BorrowService {

    private final BorrowRepository borrowRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;

    @Value("${app.borrow.limit:5}")
    private int borrowLimit;

    @Value("${app.borrow.days:14}")
    private int borrowDays;

    public BorrowService(BorrowRepository borrowRepository,
                         BookRepository bookRepository,
                         UserRepository userRepository) {
        this.borrowRepository = borrowRepository;
        this.bookRepository = bookRepository;
        this.userRepository = userRepository;
    }

    // ===== BORROW =====
    @Transactional
    public BorrowResponse borrow(String userEmail, BorrowRequest req) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (Boolean.FALSE.equals(user.getActive())) {
            throw new RuntimeException("Your account is inactive");
        }

        Book book = bookRepository.findById(req.getBookId())
                .orElseThrow(() -> new RuntimeException("Book not found"));

        if (Boolean.FALSE.equals(book.getActive())) {
            throw new RuntimeException("Book is not available");
        }

        if (book.getAvailableQty() == null || book.getAvailableQty() <= 0) {
            throw new RuntimeException("Book is currently unavailable");
        }

        long currentBorrows = borrowRepository.countByUserIdAndStatus(user.getId(), BorrowStatus.BORROWED);
        if (currentBorrows >= borrowLimit) {
            throw new RuntimeException("Borrow limit reached (" + borrowLimit + " books)");
        }

        boolean alreadyBorrowed = borrowRepository
                .existsByUserIdAndBookIdAndStatus(user.getId(), book.getId(), BorrowStatus.BORROWED);
        if (alreadyBorrowed) {
            throw new RuntimeException("You have already borrowed this book");
        }

        // Decrease available quantity
        book.setAvailableQty(book.getAvailableQty() - 1);
        bookRepository.save(book);

        LocalDate today = LocalDate.now();
        Borrow borrow = Borrow.builder()
                .user(user)
                .book(book)
                .borrowDate(today)
                .dueDate(today.plusDays(borrowDays))
                .status(BorrowStatus.BORROWED)
                .build();

        return toResponse(borrowRepository.save(borrow));
    }

    // ===== RETURN =====
    @Transactional
    public BorrowResponse returnBook(Long borrowId, String requesterEmail, boolean isAdmin) {
        Borrow borrow = borrowRepository.findById(borrowId)
                .orElseThrow(() -> new RuntimeException("Borrow record not found"));

        if (!isAdmin && !borrow.getUser().getEmail().equals(requesterEmail)) {
            throw new RuntimeException("You cannot return another user's book");
        }

        if (borrow.getStatus() == BorrowStatus.RETURNED) {
            throw new RuntimeException("Book already returned");
        }

        Book book = borrow.getBook();
        book.setAvailableQty(book.getAvailableQty() + 1);
        bookRepository.save(book);

        borrow.setReturnDate(LocalDate.now());
        borrow.setStatus(BorrowStatus.RETURNED);

        return toResponse(borrowRepository.save(borrow));
    }

    // ===== LIST =====
    public List<BorrowResponse> myBorrows(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return borrowRepository.findByUserIdOrderByBorrowDateDesc(user.getId())
                .stream().map(this::toResponse).toList();
    }

    public List<BorrowResponse> allBorrows() {
        return borrowRepository.findAll()
                .stream().map(this::toResponse).toList();
    }

    // ===== MAPPER =====
    private BorrowResponse toResponse(Borrow b) {
        // Mark overdue dynamically on response
        BorrowStatus status = b.getStatus();
        if (status == BorrowStatus.BORROWED
                && b.getDueDate() != null
                && LocalDate.now().isAfter(b.getDueDate())) {
            status = BorrowStatus.OVERDUE;
        }

        return BorrowResponse.builder()
                .id(b.getId())
                .bookId(b.getBook().getId())
                .bookTitle(b.getBook().getTitle())
                .bookAuthor(b.getBook().getAuthor())
                .userId(b.getUser().getId())
                .userName(b.getUser().getName())
                .userEmail(b.getUser().getEmail())
                .borrowDate(b.getBorrowDate())
                .dueDate(b.getDueDate())
                .returnDate(b.getReturnDate())
                .status(status)
                .build();
    }
}