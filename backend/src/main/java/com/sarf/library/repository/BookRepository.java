package com.sarf.library.repository;

import com.sarf.library.entity.Book;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BookRepository extends JpaRepository<Book, Long> {

    Optional<Book> findByIsbn(String isbn);

    boolean existsByIsbn(String isbn);

    @Query("""
    SELECT b FROM Book b
    WHERE b.active = true
      AND (:search IS NULL OR LOWER(b.title) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))
                            OR LOWER(b.author) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))
                            OR LOWER(b.isbn)   LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))
      AND (:category IS NULL OR b.category = :category)
      AND (:availableOnly = false OR b.availableQty > 0)
    """)
    Page<Book> searchBooks(@Param("search") String search,
                           @Param("category") String category,
                           @Param("availableOnly") boolean availableOnly,
                           Pageable pageable);
}
