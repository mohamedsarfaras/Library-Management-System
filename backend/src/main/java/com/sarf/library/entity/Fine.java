package com.sarf.library.entity;

import com.sarf.library.enums.FineStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "fines", indexes = {
        @Index(name = "idx_fine_user", columnList = "user_id"),
        @Index(name = "idx_fine_status", columnList = "status"),
        @Index(name = "idx_fine_borrow", columnList = "borrow_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Fine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "borrow_id", nullable = false, unique = true)
    private Borrow borrow;

    @Column(nullable = false)
    private Double amount;

    @Column(nullable = false, length = 255)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FineStatus status;

    @Column(nullable = false, updatable = false)
    private LocalDateTime issuedDate;

    @Column
    private LocalDateTime paidDate;

    // User-requested waive flag. Set true when a user requests a waive;
    // cleared when the fine transitions to PAID or WAIVED.
    @Column(nullable = false)
    private Boolean waiveRequested = false;

    @PrePersist
    protected void onCreate() {
        if (this.issuedDate == null) this.issuedDate = LocalDateTime.now();
        if (this.status == null) this.status = FineStatus.PENDING;
        if (this.waiveRequested == null) this.waiveRequested = false;
    }
}