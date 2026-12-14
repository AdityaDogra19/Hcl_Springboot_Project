package com.fooddash.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Billing {

    public static final BigDecimal DELIVERY_FEE = new BigDecimal("40");
    public static final BigDecimal TAX_RATE = new BigDecimal("0.05");

    private Billing() {}

    public static BigDecimal taxes(BigDecimal subtotal) {
        return subtotal.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal deliveryFee(BigDecimal subtotal) {
        return subtotal.signum() > 0 ? DELIVERY_FEE : BigDecimal.ZERO;
    }

    public static BigDecimal total(BigDecimal subtotal) {
        return subtotal.add(deliveryFee(subtotal)).add(taxes(subtotal)).setScale(2, RoundingMode.HALF_UP);
    }
}
