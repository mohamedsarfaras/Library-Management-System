package com.sarf.library.controller;

import com.sarf.library.dto.BorrowRequest;
import com.sarf.library.dto.BorrowResponse;
import com.sarf.library.service.BorrowService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/borrows")
public class BorrowController {

    private final BorrowService borrowService;

    public BorrowController(BorrowService borrowService) {
        this.borrowService = borrowService;
    }

    // User borrows a book
    @PostMapping
    public ResponseEntity<BorrowResponse> borrow(Authentication auth,
                                                 @Valid @RequestBody BorrowRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(borrowService.borrow(auth.getName(), req));
    }

    // User views own borrows
    @GetMapping("/my")
    public ResponseEntity<List<BorrowResponse>> myBorrows(Authentication auth) {
        return ResponseEntity.ok(borrowService.myBorrows(auth.getName()));
    }

    // Admin views all
    @GetMapping
    public ResponseEntity<List<BorrowResponse>> all() {
        return ResponseEntity.ok(borrowService.allBorrows());
    }

    // Return (user owns it, or admin)
    @PutMapping("/{id}/return")
    public ResponseEntity<BorrowResponse> returnBook(@PathVariable Long id,
                                                     Authentication auth) {
        boolean isAdmin = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> a.equals("ROLE_ADMIN"));
        return ResponseEntity.ok(borrowService.returnBook(id, auth.getName(), isAdmin));
    }
}