package com.fooddash.controller;

import com.fooddash.controller.dto.AdminStats;
import com.fooddash.controller.dto.UserDto;
import com.fooddash.domain.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepo;
    private final RestaurantRepository restaurantRepo;
    private final OrderRepository orderRepo;

    public AdminController(UserRepository userRepo, RestaurantRepository restaurantRepo,
                           OrderRepository orderRepo) {
        this.userRepo = userRepo;
        this.restaurantRepo = restaurantRepo;
        this.orderRepo = orderRepo;
    }

    @GetMapping("/restaurants")
    public List<Restaurant> restaurants() {
        return restaurantRepo.findAll();
    }

    @GetMapping("/restaurants/pending")
    public List<Restaurant> pending() {
        return restaurantRepo.findByIsApprovedFalse();
    }

    @PatchMapping("/restaurants/{id}/approve")
    public Restaurant approve(@PathVariable Long id) {
        Restaurant r = restaurantRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        r.setIsApproved(true);
        return restaurantRepo.save(r);
    }

    @PatchMapping("/restaurants/{id}/reject")
    public Restaurant reject(@PathVariable Long id) {
        Restaurant r = restaurantRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        r.setIsApproved(false);
        return restaurantRepo.save(r);
    }

    @GetMapping("/users")
    public List<UserDto> users() {
        return userRepo.findAll().stream().map(u -> {
            UserDto d = new UserDto();
            d.setId(u.getId());
            d.setFullName(u.getFullName());
            d.setEmail(u.getEmail());
            d.setPhone(u.getPhone());
            d.setRole(u.getRole());
            return d;
        }).toList();
    }

    @GetMapping("/orders")
    public List<FoodOrder> orders() {
        return orderRepo.findAllByOrderByPlacedAtDesc();
    }

    @GetMapping("/stats")
    public AdminStats stats() {
        List<FoodOrder> orders = orderRepo.findAll();
        BigDecimal revenue = orders.stream()
                .filter(o -> o.getStatus() == OrderStatus.DELIVERED)
                .map(FoodOrder::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new AdminStats(
                userRepo.count(),
                restaurantRepo.count(),
                orders.size(),
                restaurantRepo.findByIsApprovedFalse().size(),
                revenue
        );
    }
}
