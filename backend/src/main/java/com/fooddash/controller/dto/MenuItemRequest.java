package com.fooddash.controller.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record MenuItemRequest(
        Long categoryId,
        @NotBlank String name,
        String description,
        @NotNull BigDecimal price,
        String imageUrl,
        Boolean isVeg,
        Boolean isAvailable
) {}
