package com.sarf.library.controller;

import com.sarf.library.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> dashboard() {
        return ResponseEntity.ok(reportService.dashboardStats());
    }

    @GetMapping("/most-borrowed")
    public ResponseEntity<List<Map<String, Object>>> mostBorrowed() {
        return ResponseEntity.ok(reportService.mostBorrowedBooks());
    }

    @GetMapping("/categories")
    public ResponseEntity<List<Map<String, Object>>> categories() {
        return ResponseEntity.ok(reportService.booksByCategory());
    }

    @GetMapping("/active-members")
    public ResponseEntity<List<Map<String, Object>>> activeMembers() {
        return ResponseEntity.ok(reportService.mostActiveMembers());
    }

    @GetMapping("/fines")
    public ResponseEntity<Map<String, Object>> fines() {
        return ResponseEntity.ok(reportService.finesSummary());
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> myStats(Authentication auth) {
        return ResponseEntity.ok(reportService.myStats(auth.getName()));
    }
}