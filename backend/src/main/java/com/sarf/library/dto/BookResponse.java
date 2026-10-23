package com.sarf.library.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookResponse {
    private Long id;
    private String title;
    private String author;
    private String isbn;
    private String category;
    private Double price;
    private Integer quantity;
    private Integer availableQty;
    private String description;
    private String coverUrl;
    private String publisher;
    private Integer publicationYear;
    private String language;
    private Boolean active;
}