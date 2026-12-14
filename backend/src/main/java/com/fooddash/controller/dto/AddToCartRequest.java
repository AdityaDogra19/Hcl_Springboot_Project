package com.fooddash.controller.dto;

import jakarta.validation.constraints.NotNull;

public record AddToCartRequest(
        @NotNull Long menuItemId,
        @NotNull Integer quantity
) {}
