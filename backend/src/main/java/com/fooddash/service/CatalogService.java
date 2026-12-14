package com.fooddash.service;

import com.fooddash.controller.dto.MenuGroup;
import com.fooddash.controller.dto.RestaurantDetail;
import com.fooddash.domain.*;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class CatalogService {

    private final RestaurantRepository restaurantRepo;
    private final MenuCategoryRepository categoryRepo;
    private final MenuItemRepository menuItemRepo;
    private final ReviewRepository reviewRepo;

    public CatalogService(RestaurantRepository restaurantRepo, MenuCategoryRepository categoryRepo,
                          MenuItemRepository menuItemRepo, ReviewRepository reviewRepo) {
        this.restaurantRepo = restaurantRepo;
        this.categoryRepo = categoryRepo;
        this.menuItemRepo = menuItemRepo;
        this.reviewRepo = reviewRepo;
    }

    public List<Restaurant> browse(String search, String cuisine, String city,
                                   Boolean vegOnly, Double minRating, String sort) {
        List<Restaurant> list = new ArrayList<>(restaurantRepo.findByIsApprovedTrue());

        if (search != null && !search.isBlank()) {
            String q = search.toLowerCase();
            // include restaurants whose name/cuisine matches OR that have a matching dish
            list = list.stream().filter(r ->
                    r.getName().toLowerCase().contains(q)
                            || (r.getCuisineType() != null && r.getCuisineType().toLowerCase().contains(q))
                            || menuItemRepo.findByRestaurantIdOrderByIdAsc(r.getId()).stream()
                            .anyMatch(mi -> mi.getName().toLowerCase().contains(q))
            ).collect(Collectors.toList());
        }
        if (cuisine != null && !cuisine.isBlank()) {
            list = list.stream()
                    .filter(r -> r.getCuisineType() != null
                            && r.getCuisineType().toLowerCase().contains(cuisine.toLowerCase()))
                    .collect(Collectors.toList());
        }
        if (city != null && !city.isBlank()) {
            list = list.stream()
                    .filter(r -> r.getCity() != null && r.getCity().equalsIgnoreCase(city))
                    .collect(Collectors.toList());
        }
        if (Boolean.TRUE.equals(vegOnly)) {
            list = list.stream().filter(r -> menuItemRepo.findByRestaurantIdOrderByIdAsc(r.getId())
                    .stream().anyMatch(mi -> Boolean.TRUE.equals(mi.getIsVeg()))).collect(Collectors.toList());
        }
        if (minRating != null) {
            list = list.stream().filter(r -> r.getRating() != null && r.getRating() >= minRating)
                    .collect(Collectors.toList());
        }

        if (sort != null) {
            switch (sort) {
                case "rating" -> list.sort(Comparator.comparing(Restaurant::getRating, Comparator.nullsLast(Comparator.reverseOrder())));
                case "deliveryTime" -> list.sort(Comparator.comparing(Restaurant::getDeliveryTimeMins, Comparator.nullsLast(Comparator.naturalOrder())));
                case "costLow" -> list.sort(Comparator.comparing(Restaurant::getCostForTwo, Comparator.nullsLast(Comparator.naturalOrder())));
                case "costHigh" -> list.sort(Comparator.comparing(Restaurant::getCostForTwo, Comparator.nullsLast(Comparator.reverseOrder())));
                default -> {}
            }
        }
        return list;
    }

    public RestaurantDetail detail(Long restaurantId) {
        Restaurant restaurant = restaurantRepo.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));

        List<MenuCategory> categories = categoryRepo.findByRestaurantIdOrderBySortOrderAsc(restaurantId);
        List<MenuItem> items = menuItemRepo.findByRestaurantIdOrderByIdAsc(restaurantId);

        Map<Long, List<MenuItem>> byCategory = items.stream()
                .collect(Collectors.groupingBy(mi -> mi.getCategoryId() == null ? 0L : mi.getCategoryId()));

        List<MenuGroup> menu = new ArrayList<>();
        for (MenuCategory cat : categories) {
            menu.add(new MenuGroup(cat, byCategory.getOrDefault(cat.getId(), List.of())));
        }
        // items with no/unknown category
        List<MenuItem> uncategorized = byCategory.getOrDefault(0L, List.of());
        if (!uncategorized.isEmpty()) {
            MenuCategory other = new MenuCategory();
            other.setName("More");
            other.setRestaurantId(restaurantId);
            menu.add(new MenuGroup(other, uncategorized));
        }

        List<Review> reviews = reviewRepo.findByRestaurantIdOrderByCreatedAtDesc(restaurantId);
        return new RestaurantDetail(restaurant, menu, reviews);
    }

    public List<String> cuisines() {
        return restaurantRepo.findByIsApprovedTrue().stream()
                .map(Restaurant::getCuisineType)
                .filter(Objects::nonNull)
                .distinct()
                .sorted()
                .collect(Collectors.toList());
    }
}
