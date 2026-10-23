package com.sarf.library.controller;

import com.sarf.library.dto.FineResponse;
import com.sarf.library.repository.UserRepository;
import com.sarf.library.service.FineService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fines")
public class FineController {

    private final FineService fineService;
    private final UserRepository userRepository;

    public FineController(FineService fineService, UserRepository userRepository) {
        this.fineService = fineService;
        this.userRepository = userRepository;
    }

    private boolean isAdmin(Authentication auth) {
        return auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(a -> a.equals("ROLE_ADMIN"));
    }

    @PostMapping("/borrow/{borrowId}")
    public ResponseEntity<FineResponse> issue(@PathVariable Long borrowId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fineService.issue(borrowId));
    }

    @PutMapping("/{id}/pay")
    public ResponseEntity<FineResponse> pay(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok(fineService.pay(id, auth.getName(), isAdmin(auth)));
    }

    @PutMapping("/{id}/waive")
    public ResponseEntity<FineResponse> waive(@PathVariable Long id) {
        return ResponseEntity.ok(fineService.waive(id));
    }

    @PutMapping("/{id}/request-waive")
    public ResponseEntity<FineResponse> requestWaive(Authentication auth, @PathVariable Long id) {
        return ResponseEntity.ok(fineService.requestWaive(id, auth.getName()));
    }

    @PutMapping("/{id}/decline-waive")
    public ResponseEntity<FineResponse> declineWaive(@PathVariable Long id) {
        return ResponseEntity.ok(fineService.declineWaive(id));
    }

    @GetMapping("/my")
    public ResponseEntity<List<FineResponse>> myFines(Authentication auth) {
        return ResponseEntity.ok(fineService.myFines(auth.getName()));
    }

    @GetMapping
    public ResponseEntity<List<FineResponse>> all() {
        return ResponseEntity.ok(fineService.allFines());
    }
}