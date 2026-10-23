package com.sarf.library.service;

import com.sarf.library.enums.BorrowStatus;
import com.sarf.library.enums.FineStatus;
import com.sarf.library.repository.BookRepository;
import com.sarf.library.repository.BorrowRepository;
import com.sarf.library.repository.FineRepository;
import com.sarf.library.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final BorrowRepository borrowRepository;
    private final FineRepository fineRepository;

    public ReportService(BookRepository bookRepository, UserRepository userRepository,
                         BorrowRepository borrowRepository, FineRepository fineRepository) {
        this.bookRepository = bookRepository;
        this.userRepository = userRepository;
        this.borrowRepository = borrowRepository;
        this.fineRepository = fineRepository;
    }

    public Map<String, Object> dashboardStats() {
        Map<String, Object> map = new HashMap<>();
        map.put("totalBooks", bookRepository.count());
        map.put("totalMembers", userRepository.count());
        long currentlyBorrowed = borrowRepository.findAll().stream()
            .filter(b -> b.getStatus() == BorrowStatus.BORROWED)
            .count();
        map.put("currentlyBorrowed", currentlyBorrowed);
        // Overdue is dynamically computed. Let's count it via JPQL or simple filter.
        long overdue = borrowRepository.findAll().stream()
            .filter(b -> b.getStatus() == BorrowStatus.BORROWED && b.getDueDate().isBefore(LocalDate.now()))
            .count();
        map.put("overdue", overdue);
        
        double finesTotal = fineRepository.findAll().stream()
            .filter(f -> f.getStatus() == FineStatus.PENDING)
            .mapToDouble(f -> f.getAmount()).sum();
        map.put("totalFines", finesTotal);
        
        return map;
    }

    public List<Map<String, Object>> booksByCategory() {
        // Group books by category
        Map<String, Long> counts = bookRepository.findAll().stream()
            .filter(b -> b.getCategory() != null && !b.getCategory().isEmpty())
            .collect(Collectors.groupingBy(b -> b.getCategory(), Collectors.counting()));
            
        return counts.entrySet().stream()
            .map(e -> {
                Map<String, Object> map = new HashMap<>();
                map.put("category", e.getKey());
                map.put("count", e.getValue());
                return map;
            })
            .collect(Collectors.toList());
    }

    public List<Map<String, Object>> mostBorrowedBooks() {
        // Simplify: count borrows by book title
        Map<String, Long> counts = borrowRepository.findAll().stream()
            .collect(Collectors.groupingBy(b -> b.getBook().getTitle(), Collectors.counting()));
            
        return counts.entrySet().stream()
            .sorted((e1, e2) -> e2.getValue().compareTo(e1.getValue()))
            .limit(5)
            .map(e -> {
                Map<String, Object> map = new HashMap<>();
                map.put("title", e.getKey());
                map.put("borrowCount", e.getValue());
                return map;
            })
            .collect(Collectors.toList());
    }

    public List<Map<String, Object>> mostActiveMembers() {
        Map<String, Long> counts = borrowRepository.findAll().stream()
            .collect(Collectors.groupingBy(b -> b.getUser().getName(), Collectors.counting()));

        return counts.entrySet().stream()
            .sorted((e1, e2) -> e2.getValue().compareTo(e1.getValue()))
            .limit(5)
            .map(e -> {
                Map<String, Object> map = new HashMap<>();
                map.put("name", e.getKey());
                map.put("borrowCount", e.getValue());
                return map;
            })
            .collect(Collectors.toList());
    }

    public Map<String, Object> finesSummary() {
        Map<String, Object> map = new HashMap<>();
        double paid = 0, pending = 0, waived = 0, thisMonth = 0;
        LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        for (var f : fineRepository.findAll()) {
            if (f.getStatus() == FineStatus.PAID) paid += f.getAmount();
            if (f.getStatus() == FineStatus.PENDING) pending += f.getAmount();
            if (f.getStatus() == FineStatus.WAIVED) waived += f.getAmount();
            if (f.getIssuedDate() != null && f.getIssuedDate().isAfter(startOfMonth)) {
                thisMonth += f.getAmount();
            }
        }
        map.put("totalCollected", paid);
        map.put("pending", pending);
        map.put("waived", waived);
        map.put("issuedThisMonth", thisMonth);
        return map;
    }

    public Map<String, Object> myStats(String email) {
        // Just return basic map for now
        return Map.of("totalBorrowed", 0);
    }
}