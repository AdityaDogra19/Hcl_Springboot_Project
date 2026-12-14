package com.fooddash.controller;

import com.fooddash.controller.dto.OrderResponse;
import com.fooddash.controller.dto.PlaceOrderRequest;
import com.fooddash.controller.dto.ReviewRequest;
import com.fooddash.domain.FoodOrder;
import com.fooddash.service.CurrentUser;
import com.fooddash.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerOrderController {

    private final OrderService orderService;
    private final CurrentUser currentUser;

    public CustomerOrderController(OrderService orderService, CurrentUser currentUser) {
        this.orderService = orderService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<FoodOrder> myOrders() {
        return orderService.customerOrders(currentUser.id());
    }

    @GetMapping("/{id}")
    public OrderResponse detail(@PathVariable Long id) {
        return orderService.detailForCustomer(currentUser.id(), id);
    }

    @PostMapping
    public OrderResponse place(@Valid @RequestBody PlaceOrderRequest req) {
        return orderService.placeOrder(currentUser.get(), req.deliveryAddress(), req.paymentMethod());
    }

    @PostMapping("/{id}/review")
    public void review(@PathVariable Long id, @Valid @RequestBody ReviewRequest req) {
        orderService.addReview(currentUser.get(), id, req);
    }
}
