package com.sarf.library.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BookRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 255)
    private String title;

    @NotBlank(message = "Author is required")
    @Size(max = 150)
    private String author;

    @Size(max = 20)
    private String isbn;

    @Size(max = 50)
    private String category;

    @PositiveOrZero(message = "Price cannot be negative")
    private Double price;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    @Size(max = 2000)
    private String description;

    @Size(max = 500)
    private String coverUrl;

    // --- New optional fields ---
    @Size(max = 150)
    private String publisher;

    @Min(value = 1000, message = "Publication year looks invalid")
    @Max(value = 2100, message = "Publication year looks invalid")
    private Integer publicationYear;

    @Size(max = 50)
    private String language;
}