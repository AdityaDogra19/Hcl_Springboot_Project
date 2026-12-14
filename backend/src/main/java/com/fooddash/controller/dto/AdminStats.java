package com.fooddash.controller.dto;

import java.math.BigDecimal;

public record AdminStats(
        long totalUsers,
        long totalRestaurants,
        long totalOrders,
        long pendingApprovals,
        BigDecimal revenue
) {}
