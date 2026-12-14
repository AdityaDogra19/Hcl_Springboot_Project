package com.fooddash.controller.dto;

import jakarta.validation.constraints.NotNull;

public record OpenRequest(
        @NotNull Boolean isOpen
) {}
