package com.sarf.library.service;

import com.sarf.library.dto.BookRequest;
import com.sarf.library.dto.BookResponse;
import com.sarf.library.entity.Book;
import com.sarf.library.repository.BookRepository;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;

@Service
public class BookService {

    private final BookRepository bookRepository;

    public BookService(BookRepository bookRepository) {
        this.bookRepository = bookRepository;
    }

    // ===== List with search / filter / pagination / sort =====
    public Page<BookResponse> list(String search, String category,
                                   boolean availableOnly, int page, int size, String sortBy, String dir) {
        Sort sort = Sort.by(Sort.Direction.fromString(dir), sortBy);
        Pageable pageable = PageRequest.of(page, size, sort);

        String searchParam = (search == null || search.isBlank()) ? null : search.trim();
        String catParam = (category == null || category.isBlank()) ? null : category.trim();

        return bookRepository.searchBooks(searchParam, catParam, availableOnly, pageable)
                .map(this::toResponse);
    }

    // ===== Get one =====
    public BookResponse getById(Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Book not found"));
        return toResponse(book);
    }

    // ===== Create =====
    public BookResponse create(BookRequest req) {
        if (req.getIsbn() != null && !req.getIsbn().isBlank()
                && bookRepository.existsByIsbn(req.getIsbn())) {
            throw new RuntimeException("Book with this ISBN already exists");
        }

        Book book = Book.builder()
                .title(req.getTitle())
                .author(req.getAuthor())
                .isbn(blankToNull(req.getIsbn()))
                .category(blankToNull(req.getCategory()))
                .price(req.getPrice())
                .quantity(req.getQuantity())
                .availableQty(req.getQuantity())
                .description(req.getDescription())
                .coverUrl(req.getCoverUrl())
                .publisher(blankToNull(req.getPublisher()))
                .publicationYear(req.getPublicationYear())
                .language(blankToNull(req.getLanguage()))
                .active(true)
                .build();

        return toResponse(bookRepository.save(book));
    }

    // ===== Update =====
    public BookResponse update(Long id, BookRequest req) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Book not found"));

        if (req.getIsbn() != null && !req.getIsbn().isBlank()
                && !req.getIsbn().equals(book.getIsbn())
                && bookRepository.existsByIsbn(req.getIsbn())) {
            throw new RuntimeException("Another book already uses this ISBN");
        }

        int previouslyBorrowed = book.getQuantity() - book.getAvailableQty();

        if (req.getQuantity() < previouslyBorrowed) {
            throw new RuntimeException("Quantity cannot be less than currently borrowed copies (" + previouslyBorrowed + ")");
        }

        book.setTitle(req.getTitle());
        book.setAuthor(req.getAuthor());
        book.setIsbn(blankToNull(req.getIsbn()));
        book.setCategory(blankToNull(req.getCategory()));
        book.setPrice(req.getPrice());
        book.setDescription(req.getDescription());
        book.setCoverUrl(req.getCoverUrl());
        book.setPublisher(blankToNull(req.getPublisher()));
        book.setPublicationYear(req.getPublicationYear());
        book.setLanguage(blankToNull(req.getLanguage()));
        book.setQuantity(req.getQuantity());
        book.setAvailableQty(req.getQuantity() - previouslyBorrowed);

        return toResponse(bookRepository.save(book));
    }

    // ===== Soft delete =====
    public void softDelete(Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Book not found"));
        book.setActive(false);
        bookRepository.save(book);
    }

    // ===== Helpers =====
    private BookResponse toResponse(Book b) {
        return BookResponse.builder()
                .id(b.getId())
                .title(b.getTitle())
                .author(b.getAuthor())
                .isbn(b.getIsbn())
                .category(b.getCategory())
                .price(b.getPrice())
                .quantity(b.getQuantity())
                .availableQty(b.getAvailableQty())
                .description(b.getDescription())
                .coverUrl(b.getCoverUrl())
                .publisher(b.getPublisher())
                .publicationYear(b.getPublicationYear())
                .language(b.getLanguage())
                .active(b.getActive())
                .build();
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}