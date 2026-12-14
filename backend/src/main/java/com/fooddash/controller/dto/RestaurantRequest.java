package com.fooddash.controller.dto;

import jakarta.validation.constraints.NotBlank;

public record RestaurantRequest(
        @NotBlank String name,
        String description,
        String cuisineType,
        String address,
        String city,
        String area,
        String imageUrl,
        Integer deliveryTimeMins,
        Integer costForTwo
) {}
