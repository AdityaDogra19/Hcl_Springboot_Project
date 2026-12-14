package com.fooddash.config;

import com.fooddash.domain.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final RestaurantRepository restaurantRepo;
    private final MenuCategoryRepository categoryRepo;
    private final MenuItemRepository menuItemRepo;
    private final PasswordEncoder encoder;

    public DataSeeder(UserRepository userRepo, RestaurantRepository restaurantRepo,
                      MenuCategoryRepository categoryRepo, MenuItemRepository menuItemRepo,
                      PasswordEncoder encoder) {
        this.userRepo = userRepo;
        this.restaurantRepo = restaurantRepo;
        this.categoryRepo = categoryRepo;
        this.menuItemRepo = menuItemRepo;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        // Demo accounts (idempotent)
        user("admin@fooddash.com", "admin", "Admin User", Role.ADMIN);
        User owner = user("owner@fooddash.com", "owner", "Restaurant Owner", Role.RESTAURANT_OWNER);
        user("delivery@fooddash.com", "delivery", "Delivery Partner", Role.DELIVERY_PARTNER);
        user("customer@fooddash.com", "customer", "Ravi Kumar", Role.CUSTOMER);

        if (restaurantRepo.count() > 0) {
            return; // already seeded
        }

        // Extra owner accounts so multiple restaurants exist
        User o2 = user("owner2@fooddash.com", "owner", "Owner Two", Role.RESTAURANT_OWNER);
        User o3 = user("owner3@fooddash.com", "owner", "Owner Three", Role.RESTAURANT_OWNER);
        User o4 = user("owner4@fooddash.com", "owner", "Owner Four", Role.RESTAURANT_OWNER);

        // The demo owner's restaurant (approved)
        seedRestaurant(owner.getId(), "Spice Garden", "Authentic North Indian curries & biryanis",
                "North Indian", "Chennai", "T. Nagar",
                "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800", 4.4, 128, 30, 500, true,
                List.of(
                        cat("Biryani", List.of(
                                item("Chicken Biryani", "Fragrant basmati rice with tender chicken", "249", false,
                                        "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600"),
                                item("Veg Biryani", "Basmati rice with fresh vegetables & spices", "199", true,
                                        "https://images.unsplash.com/photo-1642821373181-696a54913e93?w=600"))),
                        cat("Curries", List.of(
                                item("Butter Chicken", "Creamy tomato gravy with grilled chicken", "289", false,
                                        "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600"),
                                item("Paneer Tikka Masala", "Cottage cheese in rich spiced gravy", "259", true,
                                        "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600"))),
                        cat("Breads", List.of(
                                item("Butter Naan", "Soft tandoor-baked bread with butter", "45", true,
                                        "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600")))));

        seedRestaurant(o2.getId(), "Pizza Palace", "Wood-fired pizzas & Italian classics",
                "Italian", "Chennai", "Anna Nagar",
                "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800", 4.2, 96, 25, 600, true,
                List.of(
                        cat("Pizzas", List.of(
                                item("Margherita", "Classic tomato, mozzarella & basil", "199", true,
                                        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600"),
                                item("Pepperoni", "Loaded with spicy pepperoni & cheese", "299", false,
                                        "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600"),
                                item("Farmhouse", "Onion, capsicum, tomato & mushroom", "279", true,
                                        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600"))),
                        cat("Sides", List.of(
                                item("Garlic Bread", "Cheesy garlic bread sticks", "129", true,
                                        "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=600")))));

        seedRestaurant(o3.getId(), "Burger Hub", "Juicy burgers & crispy fries",
                "American", "Chennai", "Velachery",
                "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800", 4.1, 74, 20, 400, true,
                List.of(
                        cat("Burgers", List.of(
                                item("Classic Chicken Burger", "Grilled chicken patty, lettuce & mayo", "159", false,
                                        "https://images.unsplash.com/photo-1550547660-d9450f859349?w=600"),
                                item("Veggie Burger", "Crispy veg patty with fresh veggies", "139", true,
                                        "https://images.unsplash.com/photo-1520072959219-c595dc870360?w=600"))),
                        cat("Sides", List.of(
                                item("French Fries", "Golden crispy salted fries", "99", true,
                                        "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600")))));

        seedRestaurant(o4.getId(), "South Spice", "Traditional South Indian tiffin",
                "South Indian", "Chennai", "Adyar",
                "https://images.unsplash.com/photo-1630383249896-424e482df921?w=800", 4.6, 210, 20, 250, true,
                List.of(
                        cat("Tiffin", List.of(
                                item("Masala Dosa", "Crispy dosa with spiced potato filling", "89", true,
                                        "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600"),
                                item("Idli (2 pcs)", "Steamed rice cakes with chutney & sambar", "59", true,
                                        "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600"),
                                item("Ghee Pongal", "Comforting rice & lentil with ghee", "99", true,
                                        "https://images.unsplash.com/photo-1666191851375-4c8c8c4f9c17?w=600")))));

        // A pending restaurant for admin approval demo (unapproved)
        seedRestaurant(o2.getId(), "Dragon Wok", "Indo-Chinese street food",
                "Chinese", "Chennai", "OMR",
                "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800", 0.0, 0, 30, 450, false,
                List.of(
                        cat("Noodles", List.of(
                                item("Veg Hakka Noodles", "Stir-fried noodles with vegetables", "149", true,
                                        "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600"),
                                item("Chicken Fried Rice", "Wok-tossed rice with chicken & egg", "179", false,
                                        "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600")))));

        System.out.println("[DataSeeder] Seeded demo users and restaurants.");
    }

    private User user(String email, String password, String name, Role role) {
        return userRepo.findByEmail(email).orElseGet(() -> {
            User u = new User();
            u.setEmail(email);
            u.setPassword(encoder.encode(password));
            u.setFullName(name);
            u.setRole(role);
            return userRepo.save(u);
        });
    }

    private record CatSeed(String name, List<MenuItem> items) {}

    private CatSeed cat(String name, List<MenuItem> items) {
        return new CatSeed(name, items);
    }

    private MenuItem item(String name, String desc, String price, boolean veg, String img) {
        MenuItem m = new MenuItem();
        m.setName(name);
        m.setDescription(desc);
        m.setPrice(new BigDecimal(price));
        m.setIsVeg(veg);
        m.setIsAvailable(true);
        m.setImageUrl(img);
        return m;
    }

    private void seedRestaurant(Long ownerId, String name, String desc, String cuisine, String city,
                                String area, String img, double rating, int ratingCount, int deliveryMins,
                                int costForTwo, boolean approved, List<CatSeed> cats) {
        Restaurant r = new Restaurant();
        r.setOwnerId(ownerId);
        r.setName(name);
        r.setDescription(desc);
        r.setCuisineType(cuisine);
        r.setCity(city);
        r.setArea(area);
        r.setAddress(area + ", " + city);
        r.setImageUrl(img);
        r.setRating(rating);
        r.setRatingCount(ratingCount);
        r.setDeliveryTimeMins(deliveryMins);
        r.setCostForTwo(costForTwo);
        r.setIsApproved(approved);
        r.setIsOpen(true);
        r = restaurantRepo.save(r);

        int sort = 0;
        for (CatSeed cs : cats) {
            MenuCategory c = new MenuCategory();
            c.setRestaurantId(r.getId());
            c.setName(cs.name());
            c.setSortOrder(sort++);
            c = categoryRepo.save(c);
            for (MenuItem m : cs.items()) {
                m.setRestaurantId(r.getId());
                m.setCategoryId(c.getId());
                menuItemRepo.save(m);
            }
        }
    }
}
