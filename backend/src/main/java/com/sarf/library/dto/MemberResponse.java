package com.sarf.library.dto;

import com.sarf.library.enums.Role;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MemberResponse {
    private Long id;
    private String name;
    private String email;
    private String phone;
    private Role role;
    private Boolean active;
    private LocalDateTime joinedDate;
    private long activeBorrows;
    private double pendingFineTotal;
}