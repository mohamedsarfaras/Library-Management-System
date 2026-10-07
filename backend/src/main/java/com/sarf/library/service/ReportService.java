package com.sarf.library.service;

import com.sarf.library.entity.Book;
import com.sarf.library.entity.Borrow;
import com.sarf.library.entity.Fine;
import com.sarf.library.enums.BorrowStatus;
import com.sarf.library.enums.FineStatus;
import com.sarf.library.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private final UserRepository userRepository;
    private final BookRepository bookRepository;
    private final BorrowRepository borrowRepository;
    private final FineRepository fineRepository;

    public ReportService(UserRepository userRepository,
                         BookRepository bookRepository,
                         BorrowRepository borrowRepository,
                         FineRepository fineRepository) {
        this.userRepository = userRepository;
        this.bookRepository = bookRepository;
        this.borrowRepository = borrowRepository;
        this.fineRepository = fineRepository;
    }

    // ===== Dashboard stats =====
    @Transactional(readOnly = true)
    public Map<String, Object> dashboardStats() {
        List<Book> allBooks = bookRepository.findAll();
        List<Borrow> allBorrows = borrowRepository.findAll();
        List<Fine> allFines = fineRepository.findAll();

        long totalBooks = allBooks.stream().filter(b -> Boolean.TRUE.equals(b.getActive())).count();
        long availableCopies = allBooks.stream()
                .filter(b -> Boolean.TRUE.equals(b.getActive()))
                .mapToLong(b -> b.getAvailableQty() == null ? 0 : b.getAvailableQty())
                .sum();
        long borrowedCopies = allBooks.stream()
                .filter(b -> Boolean.TRUE.equals(b.getActive()))
                .mapToLong(b -> (b.getQuantity() == null ? 0 : b.getQuantity())
                        - (b.getAvailableQty() == null ? 0 : b.getAvailableQty()))
                .sum();
        long totalMembers = userRepository.count();
        long activeBorrows = borrowRepository.countByUserIdAndStatus(0L, BorrowStatus.BORROWED); // placeholder, replaced below
        // real active count
        activeBorrows = allBorrows.stream().filter(b -> b.getStatus() == BorrowStatus.BORROWED).count();

        long overdueCount = allBorrows.stream()
                .filter(b -> b.getStatus() == BorrowStatus.BORROWED
                        && b.getDueDate() != null
                        && LocalDate.now().isAfter(b.getDueDate()))
                .count();

        double pendingFineTotal = allFines.stream()
                .filter(f -> f.getStatus() == FineStatus.PENDING)
                .mapToDouble(Fine::getAmount).sum();

        double collectedFineTotal = allFines.stream()
                .filter(f -> f.getStatus() == FineStatus.PAID)
                .mapToDouble(Fine::getAmount).sum();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalBooks", totalBooks);
        m.put("availableCopies", availableCopies);
        m.put("borrowedCopies", borrowedCopies);
        m.put("totalMembers", totalMembers);
        m.put("activeBorrows", activeBorrows);
        m.put("overdueCount", overdueCount);
        m.put("pendingFineTotal", pendingFineTotal);
        m.put("collectedFineTotal", collectedFineTotal);
        return m;
    }

    // ===== Most borrowed books =====
    @Transactional(readOnly = true)
    public List<Map<String, Object>> mostBorrowedBooks() {
        Map<Long, Long> counts = borrowRepository.findAll().stream()
                .collect(Collectors.groupingBy(b -> b.getBook().getId(), Collectors.counting()));

        return counts.entrySet().stream()
                .sorted(Map.Entry.<Long, Long>comparingByValue().reversed())
                .limit(10)
                .map(e -> {
                    Book b = bookRepository.findById(e.getKey()).orElse(null);
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("bookId", e.getKey());
                    m.put("title", b != null ? b.getTitle() : "Unknown");
                    m.put("author", b != null ? b.getAuthor() : "Unknown");
                    m.put("borrowCount", e.getValue());
                    return m;
                })
                .toList();
    }

    // ===== Books by category =====
    @Transactional(readOnly = true)
    public List<Map<String, Object>> booksByCategory() {
        Map<String, Long> counts = bookRepository.findAll().stream()
                .filter(b -> Boolean.TRUE.equals(b.getActive()))
                .collect(Collectors.groupingBy(
                        b -> b.getCategory() == null ? "Uncategorized" : b.getCategory(),
                        Collectors.counting()));

        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("category", e.getKey());
                    m.put("count", e.getValue());
                    return m;
                })
                .toList();
    }

    // ===== Most active members =====
    @Transactional(readOnly = true)
    public List<Map<String, Object>> mostActiveMembers() {
        Map<Long, Long> counts = borrowRepository.findAll().stream()
                .collect(Collectors.groupingBy(b -> b.getUser().getId(), Collectors.counting()));

        return counts.entrySet().stream()
                .sorted(Map.Entry.<Long, Long>comparingByValue().reversed())
                .limit(10)
                .map(e -> {
                    var u = userRepository.findById(e.getKey()).orElse(null);
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("userId", e.getKey());
                    m.put("name", u != null ? u.getName() : "Unknown");
                    m.put("email", u != null ? u.getEmail() : "Unknown");
                    m.put("borrowCount", e.getValue());
                    return m;
                })
                .toList();
    }

    // ===== Fines summary =====
    @Transactional(readOnly = true)
    public Map<String, Object> finesSummary() {
        List<Fine> fines = fineRepository.findAll();
        double pending = fines.stream().filter(f -> f.getStatus() == FineStatus.PENDING)
                .mapToDouble(Fine::getAmount).sum();
        double paid = fines.stream().filter(f -> f.getStatus() == FineStatus.PAID)
                .mapToDouble(Fine::getAmount).sum();
        double waived = fines.stream().filter(f -> f.getStatus() == FineStatus.WAIVED)
                .mapToDouble(Fine::getAmount).sum();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("pendingTotal", pending);
        m.put("paidTotal", paid);
        m.put("waivedTotal", waived);
        m.put("pendingCount", fines.stream().filter(f -> f.getStatus() == FineStatus.PENDING).count());
        m.put("paidCount", fines.stream().filter(f -> f.getStatus() == FineStatus.PAID).count());
        m.put("waivedCount", fines.stream().filter(f -> f.getStatus() == FineStatus.WAIVED).count());
        return m;
    }

    // ===== Personal stats for the logged-in user =====
    @Transactional(readOnly = true)
    public Map<String, Object> myStats(String userEmail) {
        var user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Long userId = user.getId();

        List<Borrow> myBorrows = borrowRepository.findByUserIdOrderByBorrowDateDesc(userId);
        List<Fine> myFines = fineRepository.findByUserIdOrderByIssuedDateDesc(userId);

        long activeBorrows = myBorrows.stream()
                .filter(b -> b.getStatus() == BorrowStatus.BORROWED)
                .count();

        long overdueBorrows = myBorrows.stream()
                .filter(b -> b.getStatus() == BorrowStatus.BORROWED
                        && b.getDueDate() != null
                        && LocalDate.now().isAfter(b.getDueDate()))
                .count();

        long totalBorrowedEver = myBorrows.size();

        double pendingFineTotal = myFines.stream()
                .filter(f -> f.getStatus() == FineStatus.PENDING)
                .mapToDouble(Fine::getAmount).sum();

        double paidFineTotal = myFines.stream()
                .filter(f -> f.getStatus() == FineStatus.PAID)
                .mapToDouble(Fine::getAmount).sum();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("userId", userId);
        m.put("name", user.getName());
        m.put("email", user.getEmail());
        m.put("activeBorrows", activeBorrows);
        m.put("overdueBorrows", overdueBorrows);
        m.put("totalBorrowedEver", totalBorrowedEver);
        m.put("pendingFineTotal", pendingFineTotal);
        m.put("paidFineTotal", paidFineTotal);
        return m;
    }
}