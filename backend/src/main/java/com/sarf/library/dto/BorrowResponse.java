package com.sarf.library.dto;

import com.sarf.library.enums.BorrowStatus;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BorrowResponse {
    private Long id;
    private Long bookId;
    private String bookTitle;
    private String bookAuthor;
    private String bookCategory; // <--- ADD THIS
    private Long userId;
    private String userName;
    private String userEmail;
    private LocalDate borrowDate;
    private LocalDate dueDate;
    private LocalDate returnDate;
    private BorrowStatus status;
    private String bookCoverUrl; // <--- ADD THIS
}