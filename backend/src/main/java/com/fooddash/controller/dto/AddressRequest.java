package com.fooddash.controller.dto;

import jakarta.validation.constraints.NotBlank;

public record AddressRequest(
        String label,
        @NotBlank String fullAddress,
        String city,
        String pincode,
        Boolean isDefault
) {}
