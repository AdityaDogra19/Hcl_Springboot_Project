package com.fooddash;

import com.fooddash.controller.dto.ReviewRequest;
import com.fooddash.domain.*;
import com.fooddash.service.OrderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class FlashBiteIntegrationTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepo;
    @Autowired private RestaurantRepository restaurantRepo;
    @Autowired private MenuItemRepository menuItemRepo;
    @Autowired private CartItemRepository cartRepo;
    @Autowired private OrderService orderService;

    private FoodOrder createReadyOrder(User customer, User owner) {
        Restaurant restaurant = restaurantRepo.findAll().stream()
                .filter(r -> r.getOwnerId().equals(owner.getId()))
                .findFirst().orElseThrow();
        MenuItem item = menuItemRepo.findAll().stream()
                .filter(m -> m.getRestaurantId().equals(restaurant.getId()))
                .findFirst().orElseThrow();

        CartItem ci = new CartItem();
        ci.setCustomerId(customer.getId());
        ci.setRestaurantId(restaurant.getId());
        ci.setMenuItemId(item.getId());
        ci.setName(item.getName());
        ci.setUnitPrice(item.getPrice());
        ci.setQuantity(2);
        cartRepo.save(ci);

        FoodOrder order = orderService.placeOrder(customer, "123 Test St", "CARD").order();
        orderService.advanceStatus(owner.getId(), order.getId(), OrderStatus.ACCEPTED);
        orderService.advanceStatus(owner.getId(), order.getId(), OrderStatus.PREPARING);
        return orderService.advanceStatus(owner.getId(), order.getId(), OrderStatus.READY);
    }

    @Test
    void jwtLoginAndRoleAuthorization() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"customer@fooddash.com\",\"password\":\"customer\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("CUSTOMER"));

        mockMvc.perform(get("/api/admin/stats").with(user("customer@fooddash.com").roles("CUSTOMER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/stats").with(user("admin@fooddash.com").roles("ADMIN")))
                .andExpect(status().isOk());
    }

    @Test
    void unauthenticatedAccessIsRejected() throws Exception {
        mockMvc.perform(get("/api/orders")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/orders/1")).andExpect(status().isForbidden());
    }

    @Test
    void pickupAndDeliveryOtpVerificationAndReuseRejection() {
        User customer = userRepo.findByEmail("customer@fooddash.com").orElseThrow();
        User owner = userRepo.findByEmail("owner@fooddash.com").orElseThrow();
        FoodOrder ready = createReadyOrder(customer, owner);
        Long riderId = ready.getDeliveryPartnerId();
        assertNotNull(riderId);

        assertThrows(IllegalArgumentException.class,
                () -> orderService.acceptDelivery(riderId, ready.getId(), "0000"));

        FoodOrder pickedUp = orderService.acceptDelivery(riderId, ready.getId(), ready.getPickupOtp());
        assertEquals(OrderStatus.OUT_FOR_DELIVERY, pickedUp.getStatus());
        assertTrue(Boolean.TRUE.equals(pickedUp.getPickupOtpUsed()));

        assertThrows(IllegalStateException.class,
                () -> orderService.acceptDelivery(riderId, ready.getId(), ready.getPickupOtp()));

        assertThrows(IllegalArgumentException.class,
                () -> orderService.updateDeliveryStatus(riderId, ready.getId(), OrderStatus.DELIVERED, "0000"));

        FoodOrder delivered = orderService.updateDeliveryStatus(riderId, ready.getId(), OrderStatus.DELIVERED, ready.getDeliveryOtp());
        assertEquals(OrderStatus.DELIVERED, delivered.getStatus());
        assertTrue(Boolean.TRUE.equals(delivered.getDeliveryOtpUsed()));

        assertThrows(IllegalStateException.class,
                () -> orderService.updateDeliveryStatus(riderId, ready.getId(), OrderStatus.DELIVERED, ready.getDeliveryOtp()));
    }

    @Test
    void flashPointsAwardedExactlyOnce() {
        User customer = userRepo.findByEmail("customer@fooddash.com").orElseThrow();
        User owner = userRepo.findByEmail("owner@fooddash.com").orElseThrow();
        int beforePoints = customer.getFlashPoints() != null ? customer.getFlashPoints() : 0;

        FoodOrder ready = createReadyOrder(customer, owner);
        Long riderId = ready.getDeliveryPartnerId();
        orderService.acceptDelivery(riderId, ready.getId(), ready.getPickupOtp());
        orderService.updateDeliveryStatus(riderId, ready.getId(), OrderStatus.DELIVERED, ready.getDeliveryOtp());

        int afterFirst = userRepo.findById(customer.getId()).orElseThrow().getFlashPoints();
        assertTrue(afterFirst > beforePoints);

        assertThrows(IllegalStateException.class,
                () -> orderService.updateDeliveryStatus(riderId, ready.getId(), OrderStatus.DELIVERED, ready.getDeliveryOtp()));

        int afterSecond = userRepo.findById(customer.getId()).orElseThrow().getFlashPoints();
        assertEquals(afterFirst, afterSecond);
    }

    @Test
    void customerCannotViewOrModifyAnotherCustomersOrder() throws Exception {
        User customerA = userRepo.findByEmail("customer@fooddash.com").orElseThrow();
        User owner = userRepo.findByEmail("owner@fooddash.com").orElseThrow();
        FoodOrder orderA = createReadyOrder(customerA, owner);

        User customerB = new User();
        customerB.setFullName("Customer B");
        customerB.setEmail("customerb@flashbite.com");
        customerB.setPassword("pass");
        customerB.setRole(Role.CUSTOMER);
        customerB = userRepo.save(customerB);

        final Long orderAId = orderA.getId();
        final Long customerBId = customerB.getId();
        assertThrows(AccessDeniedException.class, () -> orderService.detailForCustomer(customerBId, orderAId));

        mockMvc.perform(get("/api/orders/" + orderAId).with(user("customerb@flashbite.com").roles("CUSTOMER")))
                .andExpect(status().isForbidden());

        User finalCustomerB = customerB;
        assertThrows(IllegalArgumentException.class,
                () -> orderService.addReview(finalCustomerB, orderAId, new ReviewRequest(5, "Hack")));
    }

    @Test
    void offlineRidersExcludedAndNoEligibleRiderHandled() {
        User customer = userRepo.findByEmail("customer@fooddash.com").orElseThrow();
        User owner = userRepo.findByEmail("owner@fooddash.com").orElseThrow();

        userRepo.findByRole(Role.DELIVERY_PARTNER).forEach(r -> {
            r.setAvailable(false);
            userRepo.save(r);
        });

        FoodOrder noRiderOrder = createReadyOrder(customer, owner);
        assertNull(noRiderOrder.getDeliveryPartnerId());

        User onlineRider = new User();
        onlineRider.setFullName("Online Rider");
        onlineRider.setEmail("online@flashbite.com");
        onlineRider.setPassword("pass");
        onlineRider.setRole(Role.DELIVERY_PARTNER);
        onlineRider.setAvailable(true);
        onlineRider = userRepo.save(onlineRider);

        FoodOrder assignedOrder = createReadyOrder(customer, owner);
        assertEquals(onlineRider.getId(), assignedOrder.getDeliveryPartnerId());
    }

    @Test
    void customerRegistrationLoginAndSecurityChecks() throws Exception {
        String email = "temp_" + System.currentTimeMillis() + "@flashbite.com";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Temp User\",\"email\":\"" + email + "\",\"password\":\"Pass123!\",\"phone\":\"9999999999\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isCreated());

        User saved = userRepo.findByEmail(email).orElseThrow();
        assertEquals(Role.CUSTOMER, saved.getRole());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Temp User\",\"email\":\"" + email + "\",\"password\":\"Pass123!\",\"phone\":\"9999999999\",\"role\":\"CUSTOMER\"}"))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"WrongPass\"}"))
                .andExpect(status().is4xxClientError());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Pass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("CUSTOMER"));
    }

    @Test
    void completeCustomerFoodOrderingWorkflowAndValidation() throws Exception {
        User customer = userRepo.findByEmail("customer@fooddash.com").orElseThrow();
        var authUser = user(customer.getEmail()).roles("CUSTOMER");

        // 1. Empty cart checkout rejected
        mockMvc.perform(post("/api/orders").with(authUser)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deliveryAddress\":\"123 Main St\",\"paymentMethod\":\"CARD\"}"))
                .andExpect(status().isBadRequest());

        // 2. Invalid restaurant & menu item IDs handled
        mockMvc.perform(get("/api/restaurants/999999"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/cart/items").with(authUser)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"menuItemId\":999999,\"quantity\":1}"))
                .andExpect(status().isBadRequest());

        // 3. Browse restaurants & menu
        mockMvc.perform(get("/api/restaurants"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").isNumber());

        Restaurant restaurant = restaurantRepo.findAll().stream()
                .filter(r -> Boolean.TRUE.equals(r.getIsApproved()))
                .findFirst().orElseThrow();
        MenuItem item = menuItemRepo.findAll().stream()
                .filter(m -> m.getRestaurantId().equals(restaurant.getId()))
                .findFirst().orElseThrow();

        mockMvc.perform(get("/api/restaurants/" + restaurant.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurant.id").value(restaurant.getId()));

        // 4. Add to cart, verify backend price calculation, and place order
        mockMvc.perform(post("/api/cart/items").with(authUser)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"menuItemId\":" + item.getId() + ",\"quantity\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal").value(item.getPrice().doubleValue() * 2));

        // 5. Add delivery address
        mockMvc.perform(post("/api/addresses").with(authUser)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"label\":\"Home\",\"fullAddress\":\"42 FlashBite Ave\",\"city\":\"Bangalore\",\"pincode\":\"560001\",\"isDefault\":true}"))
                .andExpect(status().isOk());

        // 6. Place order & verify in order history
        mockMvc.perform(post("/api/orders").with(authUser)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deliveryAddress\":\"42 FlashBite Ave\",\"paymentMethod\":\"CARD\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order.status").value("PLACED"));

        mockMvc.perform(get("/api/orders").with(authUser))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].deliveryAddress").value("42 FlashBite Ave"));
    }

    @Test
    void restaurantOwnerWorkflowAndSecurity() throws Exception {
        User owner = userRepo.findByEmail("owner@fooddash.com").orElseThrow();
        User customer = userRepo.findByEmail("customer@fooddash.com").orElseThrow();
        var ownerAuth = user(owner.getEmail()).roles("RESTAURANT_OWNER");
        var custAuth = user(customer.getEmail()).roles("CUSTOMER");

        // 1. CUSTOMER cannot access owner endpoints
        mockMvc.perform(get("/api/owner/restaurant").with(custAuth))
                .andExpect(status().isForbidden());

        // 2. Owner can view their own restaurant
        mockMvc.perform(get("/api/owner/restaurant").with(ownerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ownerId").value(owner.getId()));

        // 3. Owner can add a menu item
        mockMvc.perform(post("/api/owner/menu-items").with(ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Flash Paneer\",\"description\":\"Spicy\",\"price\":249.0,\"isVeg\":true,\"isAvailable\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Flash Paneer"));

        // 4. Cross-owner isolation: another owner cannot advance this owner's order
        FoodOrder ready = createReadyOrder(customer, owner);
        User otherOwner = new User();
        otherOwner.setFullName("Other Owner");
        otherOwner.setEmail("otherowner@flashbite.com");
        otherOwner.setPassword("pass");
        otherOwner.setRole(Role.RESTAURANT_OWNER);
        otherOwner = userRepo.save(otherOwner);
        final Long otherOwnerId = otherOwner.getId();
        assertThrows(IllegalArgumentException.class,
                () -> orderService.advanceStatus(otherOwnerId, ready.getId(), OrderStatus.DELIVERED));

        // 5. Owner can view incoming orders
        mockMvc.perform(get("/api/owner/orders").with(ownerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").isNumber());
    }

    @Test
    void deliveryPartnerWorkflowAndSecurity() throws Exception {
        User customer = userRepo.findByEmail("customer@fooddash.com").orElseThrow();
        User owner = userRepo.findByEmail("owner@fooddash.com").orElseThrow();
        User rider = userRepo.findByEmail("delivery@fooddash.com").orElseThrow();
        var riderAuth = user(rider.getEmail()).roles("DELIVERY_PARTNER");
        var custAuth = user(customer.getEmail()).roles("CUSTOMER");
        var ownerAuth = user(owner.getEmail()).roles("RESTAURANT_OWNER");

        // 1. CUSTOMER & RESTAURANT_OWNER cannot access delivery endpoints
        mockMvc.perform(get("/api/delivery/orders").with(custAuth)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/delivery/orders").with(ownerAuth)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/delivery/availability").with(custAuth)).andExpect(status().isForbidden());

        // 2. Toggle availability OFFLINE -> ONLINE persisted in MySQL
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/delivery/availability")
                        .with(riderAuth).contentType(MediaType.APPLICATION_JSON).content("{\"available\":false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.available").value(false));
        assertFalse(userRepo.findById(rider.getId()).orElseThrow().getAvailable());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/delivery/availability")
                        .with(riderAuth).contentType(MediaType.APPLICATION_JSON).content("{\"available\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.available").value(true));

        // 3. Pickup, manual location update, and cross-rider isolation
        FoodOrder ready = createReadyOrder(customer, owner);
        Long assignedRiderId = ready.getDeliveryPartnerId();
        assertNotNull(assignedRiderId);

        orderService.acceptDelivery(assignedRiderId, ready.getId(), ready.getPickupOtp());
        FoodOrder located = orderService.updateRiderLocation(assignedRiderId, ready.getId(), 12.9716, 77.5946);
        assertEquals(12.9716, located.getRiderLat());
        assertEquals(77.5946, located.getRiderLng());
        assertNotNull(located.getRiderLocationUpdatedAt());

        User otherRider = new User();
        otherRider.setFullName("Other Rider");
        otherRider.setEmail("otherrider@flashbite.com");
        otherRider.setPassword("pass");
        otherRider.setRole(Role.DELIVERY_PARTNER);
        otherRider = userRepo.save(otherRider);
        final Long otherRiderId = otherRider.getId();
        assertThrows(IllegalArgumentException.class,
                () -> orderService.updateDeliveryStatus(otherRiderId, ready.getId(), OrderStatus.DELIVERED, ready.getDeliveryOtp()));
    }

    @Test
    void adminWorkflowAndSecurityAudit() throws Exception {
        var adminAuth = user("admin@fooddash.com").roles("ADMIN");
        var custAuth = user("customer@fooddash.com").roles("CUSTOMER");
        var ownerAuth = user("owner@fooddash.com").roles("RESTAURANT_OWNER");
        var riderAuth = user("delivery@fooddash.com").roles("DELIVERY_PARTNER");

        // 1. Non-admin roles rejected on admin endpoints
        mockMvc.perform(get("/api/admin/users").with(custAuth)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/restaurants").with(ownerAuth)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/orders").with(riderAuth)).andExpect(status().isForbidden());

        // 2. Admin can view users without password leakage
        mockMvc.perform(get("/api/admin/users").with(adminAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").isNotEmpty())
                .andExpect(jsonPath("$[0].password").doesNotExist());

        // 3. Admin can view restaurants, pending approvals, orders, and live stats
        mockMvc.perform(get("/api/admin/restaurants").with(adminAuth)).andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/restaurants/pending").with(adminAuth)).andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/orders").with(adminAuth)).andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/stats").with(adminAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsers").isNumber())
                .andExpect(jsonPath("$.totalRestaurants").isNumber())
                .andExpect(jsonPath("$.totalOrders").isNumber())
                .andExpect(jsonPath("$.revenue").isNumber());

        // 4. Approve & reject restaurant updates MySQL
        Restaurant r = restaurantRepo.findAll().get(0);
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/admin/restaurants/" + r.getId() + "/reject").with(adminAuth))
                .andExpect(status().isOk());
        assertFalse(restaurantRepo.findById(r.getId()).orElseThrow().getIsApproved());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/admin/restaurants/" + r.getId() + "/approve").with(adminAuth))
                .andExpect(status().isOk());
        assertTrue(restaurantRepo.findById(r.getId()).orElseThrow().getIsApproved());
    }
}
