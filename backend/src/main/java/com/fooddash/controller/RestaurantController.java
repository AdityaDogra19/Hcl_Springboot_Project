package com.fooddash.controller;

import com.fooddash.controller.dto.RestaurantDetail;
import com.fooddash.domain.Restaurant;
import com.fooddash.service.CatalogService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/restaurants")
public class RestaurantController {

    private final CatalogService catalogService;

    public RestaurantController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public List<Restaurant> browse(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String cuisine,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Boolean vegOnly,
            @RequestParam(required = false) Double minRating,
            @RequestParam(required = false) String sort) {
        return catalogService.browse(search, cuisine, city, vegOnly, minRating, sort);
    }

    @GetMapping("/cuisines")
    public List<String> cuisines() {
        return catalogService.cuisines();
    }

    @GetMapping("/{id}")
    public RestaurantDetail detail(@PathVariable Long id) {
        return catalogService.detail(id);
    }
}
