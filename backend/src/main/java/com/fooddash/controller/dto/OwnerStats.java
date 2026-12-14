package com.fooddash.controller.dto;

import java.math.BigDecimal;

public record OwnerStats(
        long todayOrders,
        long totalOrders,
        long activeOrders,
        BigDecimal revenue,
        double avgRating
) {}
