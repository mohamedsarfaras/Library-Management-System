package com.sarf.library.service;

import com.sarf.library.dto.MemberResponse;
import com.sarf.library.entity.Fine;
import com.sarf.library.entity.User;
import com.sarf.library.enums.BorrowStatus;
import com.sarf.library.enums.FineStatus;
import com.sarf.library.enums.Role;
import com.sarf.library.repository.BorrowRepository;
import com.sarf.library.repository.FineRepository;
import com.sarf.library.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MemberService {

    private final UserRepository userRepository;
    private final BorrowRepository borrowRepository;
    private final FineRepository fineRepository;

    public MemberService(UserRepository userRepository,
                         BorrowRepository borrowRepository,
                         FineRepository fineRepository) {
        this.userRepository = userRepository;
        this.borrowRepository = borrowRepository;
        this.fineRepository = fineRepository;
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> listAll() {
        return userRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public MemberResponse getById(Long id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Member not found"));
        return toResponse(u);
    }

    @Transactional
    public MemberResponse setActive(Long id, boolean active) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Member not found"));
        
        // PROTECT SARF
        if ("administrator@test.com".equalsIgnoreCase(u.getEmail()) && !active) {
            throw new RuntimeException("The root administrator cannot be deactivated.");
        }
        
        u.setActive(active);
        return toResponse(userRepository.save(u));
    }

    @Transactional
    public MemberResponse changeRole(Long id, Role newRole, String actingEmail) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        // PROTECT SARF
        if ("administrator@test.com".equalsIgnoreCase(target.getEmail())) {
            throw new RuntimeException("The root administrator role cannot be changed.");
        }

        if (target.getRole() == newRole) {
            throw new RuntimeException("Already " + newRole);
        }

        if (target.getEmail().equals(actingEmail)) {
            throw new RuntimeException("You cannot change your own role");
        }

        if (newRole == Role.USER && target.getRole() == Role.ADMIN) {
            long adminCount = userRepository.findAll().stream()
                    .filter(u -> u.getRole() == Role.ADMIN)
                    .count();
            if (adminCount <= 1) {
                throw new RuntimeException("Cannot demote the last remaining admin");
            }
        }

        target.setRole(newRole);
        if (newRole == Role.ADMIN) {
            target.setActive(true);
        }

        return toResponse(userRepository.save(target));
    }

    private MemberResponse toResponse(User u) {
        long activeBorrows = borrowRepository.countByUserIdAndStatus(u.getId(), BorrowStatus.BORROWED);

        double pendingTotal = fineRepository.findByUserIdAndStatus(u.getId(), FineStatus.PENDING)
                .stream()
                .mapToDouble(Fine::getAmount)
                .sum();

        return MemberResponse.builder()
                .id(u.getId())
                .name(u.getName())
                .email(u.getEmail())
                .phone(u.getPhone())
                .role(u.getRole())
                .active(u.getActive())
                .joinedDate(u.getJoinedDate())
                .activeBorrows(activeBorrows)
                .pendingFineTotal(pendingTotal)
                .build();
    }
}