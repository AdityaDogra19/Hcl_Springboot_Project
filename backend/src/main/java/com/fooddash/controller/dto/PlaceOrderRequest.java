package com.fooddash.controller.dto;

import jakarta.validation.constraints.NotBlank;

public record PlaceOrderRequest(
        @NotBlank String deliveryAddress,
        @NotBlank String paymentMethod
) {}
