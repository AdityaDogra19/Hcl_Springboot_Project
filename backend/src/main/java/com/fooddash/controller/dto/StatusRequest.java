package com.fooddash.controller.dto;

import com.fooddash.domain.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record StatusRequest(
        @NotNull OrderStatus status
) {}
