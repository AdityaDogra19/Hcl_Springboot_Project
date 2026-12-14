package com.fooddash.controller.dto;

import com.fooddash.domain.FoodOrder;
import com.fooddash.domain.OrderItem;
import java.util.List;

public record OrderResponse(
        FoodOrder order,
        List<OrderItem> items
) {}
