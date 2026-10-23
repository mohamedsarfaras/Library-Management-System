package com.sarf.library.controller;

import com.sarf.library.dto.MemberResponse;
import com.sarf.library.enums.Role;
import com.sarf.library.service.MemberService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/members")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping
    public ResponseEntity<List<MemberResponse>> list() {
        return ResponseEntity.ok(memberService.listAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MemberResponse> getOne(@PathVariable Long id) {
        return ResponseEntity.ok(memberService.getById(id));
    }

    @PutMapping("/{id}/activate")
    public ResponseEntity<MemberResponse> activate(@PathVariable Long id) {
        return ResponseEntity.ok(memberService.setActive(id, true));
    }

    @PutMapping("/{id}/deactivate")
    public ResponseEntity<MemberResponse> deactivate(@PathVariable Long id) {
        return ResponseEntity.ok(memberService.setActive(id, false));
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<MemberResponse> changeRole(Authentication auth,
                                                     @PathVariable Long id,
                                                     @RequestBody RoleRequest req) {
        return ResponseEntity.ok(memberService.changeRole(id, req.getRole(), auth.getName()));
    }

    // Inner DTO for the role request body
    public static class RoleRequest {
        private Role role;
        public Role getRole() { return role; }
        public void setRole(Role role) { this.role = role; }
    }
}