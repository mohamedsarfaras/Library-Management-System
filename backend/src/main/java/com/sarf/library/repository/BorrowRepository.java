package com.sarf.library.repository;

import com.sarf.library.entity.Borrow;
import com.sarf.library.enums.BorrowStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BorrowRepository extends JpaRepository<Borrow, Long> {

    List<Borrow> findByUserIdOrderByBorrowDateDesc(Long userId);

    List<Borrow> findByUserIdAndStatus(Long userId, BorrowStatus status);

    List<Borrow> findByStatus(BorrowStatus status);

    long countByUserIdAndStatus(Long userId, BorrowStatus status);

    boolean existsByUserIdAndBookIdAndStatus(Long userId, Long bookId, BorrowStatus status);
}