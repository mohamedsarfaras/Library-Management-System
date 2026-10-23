package com.sarf.library.dto;

import com.sarf.library.enums.FineStatus;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FineResponse {
    private Long id;
    private Long userId;
    private String userName;
    private String userEmail;
    private Long borrowId;
    private Long bookId;
    private String bookTitle;
    private Double amount;
    private String reason;
    private FineStatus status;
    private LocalDateTime issuedDate;
    private LocalDateTime paidDate;
    private Boolean waiveRequested;
    // Surfaced from the related Borrow
    private LocalDate borrowDate;
    private LocalDate dueDate;
}