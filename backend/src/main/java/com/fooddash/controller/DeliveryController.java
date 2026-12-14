package com.fooddash.controller;

import com.fooddash.controller.dto.OrderResponse;
import com.fooddash.controller.dto.StatusRequest;
import com.fooddash.domain.FoodOrder;
import com.fooddash.domain.OrderStatus;
import com.fooddash.domain.User;
import com.fooddash.domain.UserRepository;
import com.fooddash.service.CurrentUser;
import com.fooddash.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/delivery")
@PreAuthorize("hasRole('DELIVERY_PARTNER')")
public class DeliveryController {

    private final OrderService orderService;
    private final CurrentUser currentUser;
    private final UserRepository userRepo;

    public DeliveryController(OrderService orderService, CurrentUser currentUser, UserRepository userRepo) {
        this.orderService = orderService;
        this.currentUser = currentUser;
        this.userRepo = userRepo;
    }

    @GetMapping("/orders")
    public List<FoodOrder> queue() {
        return orderService.deliveryQueue(currentUser.id());
    }

    @GetMapping("/orders/{id}")
    public OrderResponse detail(@PathVariable Long id) {
        return orderService.detail(id);
    }

    @PatchMapping("/orders/{id}/accept")
    public FoodOrder accept(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        String otp = body != null ? body.get("otp") : null;
        return orderService.acceptDelivery(currentUser.id(), id, otp);
    }

    @PatchMapping("/orders/{id}/status")
    public FoodOrder status(@PathVariable Long id, @RequestBody Map<String, String> body) {
        OrderStatus st = OrderStatus.valueOf(body.get("status"));
        return orderService.updateDeliveryStatus(currentUser.id(), id, st, body.get("otp"));
    }

    @PatchMapping("/availability")
    public Map<String, Object> setAvailability(@RequestBody Map<String, Boolean> body) {
        User rider = userRepo.findById(currentUser.id()).orElseThrow();
        boolean avail = Boolean.TRUE.equals(body.get("available"));
        rider.setAvailable(avail);
        userRepo.save(rider);
        return Map.of("available", avail);
    }

    @GetMapping("/availability")
    public Map<String, Object> getAvailability() {
        User rider = userRepo.findById(currentUser.id()).orElseThrow();
        return Map.of("available", Boolean.TRUE.equals(rider.getAvailable()));
    }

    @PatchMapping("/orders/{id}/location")
    public FoodOrder location(@PathVariable Long id, @RequestBody Map<String, Double> body) {
        return orderService.updateRiderLocation(currentUser.id(), id, body.get("lat"), body.get("lng"));
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        long delivered = orderService.deliveredCount(currentUser.id());
        return Map.of("delivered", delivered, "earnings", delivered * 30);
    }
}
