package com.fooddash.controller.dto;

import com.fooddash.domain.MenuCategory;
import com.fooddash.domain.MenuItem;
import java.util.List;

public record MenuGroup(
        MenuCategory category,
        List<MenuItem> items
) {}
