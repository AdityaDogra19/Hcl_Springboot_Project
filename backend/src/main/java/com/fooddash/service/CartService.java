package com.fooddash.service;

import com.fooddash.controller.dto.CartResponse;
import com.fooddash.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {

    private final CartItemRepository cartRepo;
    private final MenuItemRepository menuItemRepo;
    private final RestaurantRepository restaurantRepo;

    public CartService(CartItemRepository cartRepo, MenuItemRepository menuItemRepo,
                       RestaurantRepository restaurantRepo) {
        this.cartRepo = cartRepo;
        this.menuItemRepo = menuItemRepo;
        this.restaurantRepo = restaurantRepo;
    }

    public CartResponse getCart(Long customerId) {
        List<CartItem> items = cartRepo.findByCustomerId(customerId);
        BigDecimal subtotal = items.stream()
                .map(i -> i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Long restaurantId = items.isEmpty() ? null : items.get(0).getRestaurantId();
        String restaurantName = null;
        if (restaurantId != null) {
            restaurantName = restaurantRepo.findById(restaurantId).map(Restaurant::getName).orElse(null);
        }
        int count = items.stream().mapToInt(CartItem::getQuantity).sum();

        return new CartResponse(restaurantId, restaurantName, items, count,
                subtotal, Billing.deliveryFee(subtotal), Billing.taxes(subtotal), Billing.total(subtotal));
    }

    @Transactional
    public CartResponse addItem(Long customerId, Long menuItemId, int quantity) {
        MenuItem item = menuItemRepo.findById(menuItemId)
                .orElseThrow(() -> new IllegalArgumentException("Menu item not found"));
        if (!Boolean.TRUE.equals(item.getIsAvailable())) {
            throw new IllegalArgumentException("This item is currently unavailable");
        }

        List<CartItem> existing = cartRepo.findByCustomerId(customerId);
        if (!existing.isEmpty() && !existing.get(0).getRestaurantId().equals(item.getRestaurantId())) {
            throw new IllegalStateException("Your cart contains items from another restaurant. Clear it to order from here.");
        }

        CartItem cartItem = cartRepo.findByCustomerIdAndMenuItemId(customerId, menuItemId).orElse(null);
        if (cartItem == null) {
            cartItem = new CartItem();
            cartItem.setCustomerId(customerId);
            cartItem.setRestaurantId(item.getRestaurantId());
            cartItem.setMenuItemId(item.getId());
            cartItem.setName(item.getName());
            cartItem.setImageUrl(item.getImageUrl());
            cartItem.setIsVeg(item.getIsVeg());
            cartItem.setUnitPrice(item.getPrice());
            cartItem.setQuantity(quantity);
        } else {
            cartItem.setQuantity(cartItem.getQuantity() + quantity);
        }
        if (cartItem.getQuantity() <= 0) {
            cartRepo.delete(cartItem);
        } else {
            cartRepo.save(cartItem);
        }
        return getCart(customerId);
    }

    @Transactional
    public CartResponse updateQuantity(Long customerId, Long cartItemId, int quantity) {
        CartItem cartItem = cartRepo.findById(cartItemId)
                .orElseThrow(() -> new IllegalArgumentException("Cart item not found"));
        if (!cartItem.getCustomerId().equals(customerId)) {
            throw new IllegalArgumentException("Not your cart item");
        }
        if (quantity <= 0) {
            cartRepo.delete(cartItem);
        } else {
            cartItem.setQuantity(quantity);
            cartRepo.save(cartItem);
        }
        return getCart(customerId);
    }

    @Transactional
    public CartResponse removeItem(Long customerId, Long cartItemId) {
        CartItem cartItem = cartRepo.findById(cartItemId)
                .orElseThrow(() -> new IllegalArgumentException("Cart item not found"));
        if (!cartItem.getCustomerId().equals(customerId)) {
            throw new IllegalArgumentException("Not your cart item");
        }
        cartRepo.delete(cartItem);
        return getCart(customerId);
    }

    @Transactional
    public CartResponse clear(Long customerId) {
        cartRepo.deleteByCustomerId(customerId);
        return getCart(customerId);
    }
}
