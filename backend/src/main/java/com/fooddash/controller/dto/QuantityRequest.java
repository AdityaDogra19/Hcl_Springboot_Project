package com.fooddash.controller.dto;

import jakarta.validation.constraints.NotNull;

public record QuantityRequest(
        @NotNull Integer quantity
) {}
