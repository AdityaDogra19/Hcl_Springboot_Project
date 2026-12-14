package com.fooddash.controller;

import com.fooddash.controller.dto.AddToCartRequest;
import com.fooddash.controller.dto.CartResponse;
import com.fooddash.controller.dto.QuantityRequest;
import com.fooddash.service.CartService;
import com.fooddash.service.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
@PreAuthorize("hasRole('CUSTOMER')")
public class CartController {

    private final CartService cartService;
    private final CurrentUser currentUser;

    public CartController(CartService cartService, CurrentUser currentUser) {
        this.cartService = cartService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public CartResponse getCart() {
        return cartService.getCart(currentUser.id());
    }

    @PostMapping("/items")
    public CartResponse add(@Valid @RequestBody AddToCartRequest req) {
        return cartService.addItem(currentUser.id(), req.menuItemId(), req.quantity());
    }

    @PatchMapping("/items/{id}")
    public CartResponse update(@PathVariable Long id, @Valid @RequestBody QuantityRequest req) {
        return cartService.updateQuantity(currentUser.id(), id, req.quantity());
    }

    @DeleteMapping("/items/{id}")
    public CartResponse remove(@PathVariable Long id) {
        return cartService.removeItem(currentUser.id(), id);
    }

    @DeleteMapping
    public CartResponse clear() {
        return cartService.clear(currentUser.id());
    }
}
