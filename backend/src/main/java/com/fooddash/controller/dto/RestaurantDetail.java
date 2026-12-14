package com.fooddash.controller.dto;

import com.fooddash.domain.Restaurant;
import com.fooddash.domain.Review;
import java.util.List;

public record RestaurantDetail(
        Restaurant restaurant,
        List<MenuGroup> menu,
        List<Review> reviews
) {}
