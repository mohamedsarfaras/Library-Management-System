package com.sarf.library.service;

import com.sarf.library.dto.FineResponse;
import com.sarf.library.entity.Borrow;
import com.sarf.library.entity.Fine;
import com.sarf.library.enums.BorrowStatus;
import com.sarf.library.enums.FineStatus;
import com.sarf.library.repository.BorrowRepository;
import com.sarf.library.repository.FineRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class FineService {

    private final FineRepository fineRepository;
    private final BorrowRepository borrowRepository;

    @Value("${app.fine.perDay:10}")
    private double finePerDay;

    @Value("${app.fine.max:500}")
    private double fineMax;

    public FineService(FineRepository fineRepository, BorrowRepository borrowRepository) {
        this.fineRepository = fineRepository;
        this.borrowRepository = borrowRepository;
    }

    // ===== ISSUE FINE (Admin) =====
    @Transactional
    public FineResponse issue(Long borrowId) {
        Borrow borrow = borrowRepository.findById(borrowId)
                .orElseThrow(() -> new RuntimeException("Borrow record not found"));

        if (fineRepository.existsByBorrowId(borrowId)) {
            throw new RuntimeException("Fine already issued for this borrow");
        }

        // Must be currently BORROWED (not returned) and past due date
        if (borrow.getStatus() == BorrowStatus.RETURNED) {
            throw new RuntimeException("Cannot issue fine for a returned book");
        }

        LocalDate today = LocalDate.now();
        if (!today.isAfter(borrow.getDueDate())) {
            throw new RuntimeException("Book is not overdue yet");
        }

        long overdueDays = ChronoUnit.DAYS.between(borrow.getDueDate(), today);
        double amount = Math.min(overdueDays * finePerDay, fineMax);

        Fine fine = Fine.builder()
                .user(borrow.getUser())
                .borrow(borrow)
                .amount(amount)
                .reason("Overdue by " + overdueDays + " day(s)")
                .status(FineStatus.PENDING)
                .build();

        return toResponse(fineRepository.save(fine));
    }

    // ===== PAY FINE (User) =====
    @Transactional
    public FineResponse pay(Long fineId, String userEmail) {
        Fine fine = fineRepository.findById(fineId)
                .orElseThrow(() -> new RuntimeException("Fine not found"));

        if (!fine.getUser().getEmail().equals(userEmail)) {
            throw new RuntimeException("You cannot pay another user's fine");
        }

        if (fine.getStatus() == FineStatus.PAID) {
            throw new RuntimeException("Fine already paid");
        }

        if (fine.getStatus() == FineStatus.WAIVED) {
            throw new RuntimeException("Fine has been waived");
        }

        fine.setStatus(FineStatus.PAID);
        fine.setPaidDate(LocalDateTime.now());

        return toResponse(fineRepository.save(fine));
    }

    // ===== WAIVE FINE (Admin) =====
    @Transactional
    public FineResponse waive(Long fineId) {
        Fine fine = fineRepository.findById(fineId)
                .orElseThrow(() -> new RuntimeException("Fine not found"));

        if (fine.getStatus() != FineStatus.PENDING) {
            throw new RuntimeException("Only pending fines can be waived");
        }

        fine.setStatus(FineStatus.WAIVED);
        return toResponse(fineRepository.save(fine));
    }

    // ===== LISTS =====
    @Transactional(readOnly = true)
    public List<FineResponse> myFines(String userEmail, com.sarf.library.repository.UserRepository userRepo) {
        Long userId = userRepo.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found")).getId();
        return fineRepository.findByUserIdOrderByIssuedDateDesc(userId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<FineResponse> allFines() {
        return fineRepository.findAllByOrderByIssuedDateDesc()
                .stream().map(this::toResponse).toList();
    }

    // ===== MAPPER =====
    private FineResponse toResponse(Fine f) {
        return FineResponse.builder()
                .id(f.getId())
                .userId(f.getUser().getId())
                .userName(f.getUser().getName())
                .userEmail(f.getUser().getEmail())
                .borrowId(f.getBorrow().getId())
                .bookId(f.getBorrow().getBook().getId())
                .bookTitle(f.getBorrow().getBook().getTitle())
                .amount(f.getAmount())
                .reason(f.getReason())
                .status(f.getStatus())
                .issuedDate(f.getIssuedDate())
                .paidDate(f.getPaidDate())
                .build();
    }
}