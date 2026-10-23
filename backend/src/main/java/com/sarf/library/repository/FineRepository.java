package com.sarf.library.repository;

import com.sarf.library.entity.Fine;
import com.sarf.library.enums.FineStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FineRepository extends JpaRepository<Fine, Long> {

    List<Fine> findByUserIdOrderByIssuedDateDesc(Long userId);

    List<Fine> findAllByOrderByIssuedDateDesc();

    Optional<Fine> findByBorrowId(Long borrowId);

    boolean existsByBorrowId(Long borrowId);

    List<Fine> findByUserIdAndStatus(Long userId, FineStatus status);

    List<Fine> findByStatus(FineStatus status);
}
