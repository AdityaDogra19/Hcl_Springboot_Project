package com.fooddash.controller;

import com.fooddash.controller.dto.*;
import com.fooddash.domain.*;
import com.fooddash.service.CurrentUser;
import com.fooddash.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/owner")
@PreAuthorize("hasRole('RESTAURANT_OWNER')")
public class OwnerController {

    private final RestaurantRepository restaurantRepo;
    private final MenuCategoryRepository categoryRepo;
    private final MenuItemRepository menuItemRepo;
    private final OrderRepository orderRepo;
    private final OrderItemRepository orderItemRepo;
    private final OrderService orderService;
    private final CurrentUser currentUser;

    public OwnerController(RestaurantRepository restaurantRepo, MenuCategoryRepository categoryRepo,
                           MenuItemRepository menuItemRepo, OrderRepository orderRepo,
                           OrderItemRepository orderItemRepo, OrderService orderService,
                           CurrentUser currentUser) {
        this.restaurantRepo = restaurantRepo;
        this.categoryRepo = categoryRepo;
        this.menuItemRepo = menuItemRepo;
        this.orderRepo = orderRepo;
        this.orderItemRepo = orderItemRepo;
        this.orderService = orderService;
        this.currentUser = currentUser;
    }

    // ---- Restaurant ----
    @GetMapping("/restaurant")
    public Restaurant myRestaurant() {
        return restaurantRepo.findByOwnerId(currentUser.id()).stream().findFirst().orElse(null);
    }

    @PostMapping("/restaurant")
    public Restaurant createRestaurant(@Valid @RequestBody RestaurantRequest req) {
        Restaurant r = restaurantRepo.findByOwnerId(currentUser.id()).stream().findFirst()
                .orElseGet(Restaurant::new);
        r.setOwnerId(currentUser.id());
        applyRestaurant(r, req);
        return restaurantRepo.save(r);
    }

    @PutMapping("/restaurant")
    public Restaurant updateRestaurant(@Valid @RequestBody RestaurantRequest req) {
        Restaurant r = ownedRestaurant();
        applyRestaurant(r, req);
        return restaurantRepo.save(r);
    }

    @PatchMapping("/restaurant/open")
    public Restaurant toggleOpen(@Valid @RequestBody OpenRequest req) {
        Restaurant r = ownedRestaurant();
        r.setIsOpen(req.isOpen());
        return restaurantRepo.save(r);
    }

    // ---- Categories ----
    @GetMapping("/categories")
    public List<MenuCategory> categories() {
        return categoryRepo.findByRestaurantIdOrderBySortOrderAsc(ownedRestaurant().getId());
    }

    @PostMapping("/categories")
    public MenuCategory createCategory(@Valid @RequestBody CategoryRequest req) {
        MenuCategory c = new MenuCategory();
        c.setRestaurantId(ownedRestaurant().getId());
        c.setName(req.name());
        c.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        return categoryRepo.save(c);
    }

    @DeleteMapping("/categories/{id}")
    public void deleteCategory(@PathVariable Long id) {
        MenuCategory c = categoryRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found"));
        if (!c.getRestaurantId().equals(ownedRestaurant().getId())) {
            throw new IllegalArgumentException("Not your category");
        }
        categoryRepo.delete(c);
    }

    // ---- Menu items ----
    @GetMapping("/menu-items")
    public List<MenuItem> menuItems() {
        return menuItemRepo.findByRestaurantIdOrderByIdAsc(ownedRestaurant().getId());
    }

    @PostMapping("/menu-items")
    public MenuItem createItem(@Valid @RequestBody MenuItemRequest req) {
        MenuItem m = new MenuItem();
        m.setRestaurantId(ownedRestaurant().getId());
        applyItem(m, req);
        return menuItemRepo.save(m);
    }

    @PutMapping("/menu-items/{id}")
    public MenuItem updateItem(@PathVariable Long id, @Valid @RequestBody MenuItemRequest req) {
        MenuItem m = ownedItem(id);
        applyItem(m, req);
        return menuItemRepo.save(m);
    }

    @DeleteMapping("/menu-items/{id}")
    public void deleteItem(@PathVariable Long id) {
        menuItemRepo.delete(ownedItem(id));
    }

    // ---- Orders ----
    @GetMapping("/orders")
    public List<FoodOrder> orders() {
        Restaurant r = restaurantRepo.findByOwnerId(currentUser.id()).stream().findFirst().orElse(null);
        if (r == null) return List.of();
        return orderRepo.findByRestaurantIdOrderByPlacedAtDesc(r.getId());
    }

    @GetMapping("/orders/{id}/items")
    public List<OrderItem> orderItems(@PathVariable Long id) {
        return orderItemRepo.findByOrderId(id);
    }

    @PatchMapping("/orders/{id}/status")
    public FoodOrder updateStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return orderService.advanceStatus(currentUser.id(), id, req.status());
    }

    // ---- Stats ----
    @GetMapping("/stats")
    public OwnerStats stats() {
        Restaurant r = restaurantRepo.findByOwnerId(currentUser.id()).stream().findFirst().orElse(null);
        if (r == null) return new OwnerStats(0, 0, 0, BigDecimal.ZERO, 0);
        List<FoodOrder> all = orderRepo.findByRestaurantIdOrderByPlacedAtDesc(r.getId());
        LocalDate today = LocalDate.now();
        long todayOrders = all.stream().filter(o -> o.getPlacedAt().toLocalDate().equals(today)).count();
        long active = all.stream().filter(o ->
                o.getStatus() != OrderStatus.DELIVERED && o.getStatus() != OrderStatus.CANCELLED).count();
        BigDecimal revenue = all.stream()
                .filter(o -> o.getStatus() == OrderStatus.DELIVERED)
                .map(FoodOrder::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new OwnerStats(todayOrders, all.size(), active, revenue,
                r.getRating() == null ? 0 : r.getRating());
    }

    // ---- helpers ----
    private Restaurant ownedRestaurant() {
        return restaurantRepo.findByOwnerId(currentUser.id()).stream().findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Create your restaurant first"));
    }

    private MenuItem ownedItem(Long id) {
        MenuItem m = menuItemRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Menu item not found"));
        if (!m.getRestaurantId().equals(ownedRestaurant().getId())) {
            throw new IllegalArgumentException("Not your menu item");
        }
        return m;
    }

    private void applyRestaurant(Restaurant r, RestaurantRequest req) {
        r.setName(req.name());
        r.setDescription(req.description());
        r.setCuisineType(req.cuisineType());
        r.setAddress(req.address());
        r.setCity(req.city());
        r.setArea(req.area());
        r.setImageUrl(req.imageUrl());
        if (req.deliveryTimeMins() != null) r.setDeliveryTimeMins(req.deliveryTimeMins());
        if (req.costForTwo() != null) r.setCostForTwo(req.costForTwo());
    }

    private void applyItem(MenuItem m, MenuItemRequest req) {
        m.setCategoryId(req.categoryId());
        m.setName(req.name());
        m.setDescription(req.description());
        m.setPrice(req.price());
        m.setImageUrl(req.imageUrl());
        m.setIsVeg(req.isVeg() == null ? true : req.isVeg());
        m.setIsAvailable(req.isAvailable() == null ? true : req.isAvailable());
    }
}
