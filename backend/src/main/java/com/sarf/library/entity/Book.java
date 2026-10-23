package com.sarf.library.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "books", indexes = {
        @Index(name = "idx_book_title", columnList = "title"),
        @Index(name = "idx_book_author", columnList = "author"),
        @Index(name = "idx_book_category", columnList = "category"),
        @Index(name = "idx_book_isbn", columnList = "isbn", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Book {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 150)
    private String author;

    @Column(unique = true, length = 20)
    private String isbn;

    @Column(length = 50)
    private String category;

    @Column
    private Double price;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false)
    private Integer availableQty;

    @Column(length = 2000)
    private String description;

    @Column(length = 500)
    private String coverUrl;

    // --- New optional fields ---
    @Column(length = 150)
    private String publisher;

    @Column
    private Integer publicationYear;

    @Column(length = 50)
    private String language;

    @Column(nullable = false)
    private Boolean active = true;

    @PrePersist
    protected void onCreate() {
        if (this.active == null) this.active = true;
        if (this.availableQty == null) this.availableQty = this.quantity;
    }
}