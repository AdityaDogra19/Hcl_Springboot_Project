package com.fooddash.controller.dto;

import com.fooddash.domain.CartItem;
import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
        Long restaurantId,
        String restaurantName,
        List<CartItem> items,
        Integer itemCount,
        BigDecimal subtotal,
        BigDecimal deliveryFee,
        BigDecimal taxes,
        BigDecimal total
) {}
