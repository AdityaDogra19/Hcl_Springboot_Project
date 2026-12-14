package com.fooddash.service;

import com.fooddash.controller.dto.OrderResponse;
import com.fooddash.controller.dto.ReviewRequest;
import com.fooddash.domain.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class OrderService {

    private final OrderRepository orderRepo;
    private final OrderItemRepository orderItemRepo;
    private final CartItemRepository cartRepo;
    private final RestaurantRepository restaurantRepo;
    private final ReviewRepository reviewRepo;
    private final UserRepository userRepo;

    public OrderService(OrderRepository orderRepo, OrderItemRepository orderItemRepo,
                        CartItemRepository cartRepo, RestaurantRepository restaurantRepo,
                        ReviewRepository reviewRepo, UserRepository userRepo) {
        this.orderRepo = orderRepo;
        this.orderItemRepo = orderItemRepo;
        this.cartRepo = cartRepo;
        this.restaurantRepo = restaurantRepo;
        this.reviewRepo = reviewRepo;
        this.userRepo = userRepo;
    }

    @Transactional
    public OrderResponse placeOrder(User customer, String deliveryAddress, String paymentMethod) {
        List<CartItem> cartItems = cartRepo.findByCustomerId(customer.getId());
        if (cartItems.isEmpty()) {
            throw new IllegalArgumentException("Your cart is empty");
        }
        Long restaurantId = cartItems.get(0).getRestaurantId();
        Restaurant restaurant = restaurantRepo.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));

        BigDecimal subtotal = cartItems.stream()
                .map(i -> i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        FoodOrder order = new FoodOrder();
        order.setCustomerId(customer.getId());
        order.setCustomerName(customer.getFullName());
        order.setRestaurantId(restaurantId);
        order.setRestaurantName(restaurant.getName());
        order.setStatus(OrderStatus.PLACED);
        order.setSubtotal(subtotal);
        order.setDeliveryFee(Billing.deliveryFee(subtotal));
        order.setTaxes(Billing.taxes(subtotal));
        order.setTotal(Billing.total(subtotal));
        order.setDeliveryAddress(deliveryAddress);
        order.setPaymentMethod(paymentMethod);
        order.setPickupOtp(String.valueOf(ThreadLocalRandom.current().nextInt(1000, 10000)));
        order.setDeliveryOtp(String.valueOf(ThreadLocalRandom.current().nextInt(1000, 10000)));
        int itemCount = cartItems.stream().mapToInt(CartItem::getQuantity).sum();
        int etaMinutes = 15 + (itemCount * 3) + 12;
        order.setEstimatedDeliveryMinutes(etaMinutes);
        order.setEstimatedDeliveryAt(LocalDateTime.now().plusMinutes(etaMinutes));
        order = orderRepo.save(order);

        for (CartItem ci : cartItems) {
            OrderItem oi = new OrderItem();
            oi.setOrderId(order.getId());
            oi.setMenuItemId(ci.getMenuItemId());
            oi.setName(ci.getName());
            oi.setQuantity(ci.getQuantity());
            oi.setUnitPrice(ci.getUnitPrice());
            orderItemRepo.save(oi);
        }
        cartRepo.deleteByCustomerId(customer.getId());

        return new OrderResponse(order, orderItemRepo.findByOrderId(order.getId()));
    }

    public OrderResponse detail(Long orderId) {
        FoodOrder order = orderRepo.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        return new OrderResponse(order, orderItemRepo.findByOrderId(orderId));
    }

    public OrderResponse detailForCustomer(Long customerId, Long orderId) {
        FoodOrder order = orderRepo.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (!order.getCustomerId().equals(customerId)) {
            throw new AccessDeniedException("Not your order");
        }
        return new OrderResponse(order, orderItemRepo.findByOrderId(orderId));
    }

    public List<FoodOrder> customerOrders(Long customerId) {
        return orderRepo.findByCustomerIdOrderByPlacedAtDesc(customerId);
    }

    @Transactional
    public void addReview(User customer, Long orderId, ReviewRequest req) {
        FoodOrder order = orderRepo.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (!order.getCustomerId().equals(customer.getId())) {
            throw new IllegalArgumentException("Not your order");
        }
        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new IllegalArgumentException("You can only review delivered orders");
        }
        if (Boolean.TRUE.equals(order.getReviewed())) {
            throw new IllegalArgumentException("You already reviewed this order");
        }

        Review review = new Review();
        review.setOrderId(orderId);
        review.setCustomerId(customer.getId());
        review.setCustomerName(customer.getFullName());
        review.setRestaurantId(order.getRestaurantId());
        review.setRating(req.rating());
        review.setComment(req.comment());
        reviewRepo.save(review);

        order.setReviewed(true);
        orderRepo.save(order);

        // recompute restaurant average rating
        Restaurant restaurant = restaurantRepo.findById(order.getRestaurantId()).orElse(null);
        if (restaurant != null) {
            List<Review> all = reviewRepo.findByRestaurantIdOrderByCreatedAtDesc(order.getRestaurantId());
            double avg = all.stream().mapToInt(Review::getRating).average().orElse(0.0);
            restaurant.setRating(Math.round(avg * 10.0) / 10.0);
            restaurant.setRatingCount(all.size());
            restaurantRepo.save(restaurant);
        }
    }

    // ---- Restaurant owner status transitions ----
    @Transactional
    public FoodOrder advanceStatus(Long ownerId, Long orderId, OrderStatus newStatus) {
        FoodOrder order = orderRepo.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        Restaurant restaurant = restaurantRepo.findById(order.getRestaurantId())
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        if (!restaurant.getOwnerId().equals(ownerId)) {
            throw new IllegalArgumentException("Not your restaurant's order");
        }
        order.setStatus(newStatus);
        LocalDateTime now = LocalDateTime.now();
        switch (newStatus) {
            case ACCEPTED -> order.setAcceptedAt(now);
            case PREPARING -> order.setPreparingAt(now);
            case READY -> {
                order.setReadyAt(now);
                if (order.getDeliveryPartnerId() == null) {
                    allocateSmartRider(order);
                }
            }
            case DELIVERED -> {
                order.setDeliveredAt(now);
                awardFlashPoints(order);
            }
            default -> {}
        }
        return orderRepo.save(order);
    }

    // ---- Delivery partner flow ----
    public List<FoodOrder> deliveryQueue(Long partnerId) {
        // orders ready/out for delivery that are unassigned or assigned to this partner
        List<FoodOrder> ready = orderRepo.findByStatusOrderByPlacedAtDesc(OrderStatus.READY);
        List<FoodOrder> mine = orderRepo.findByDeliveryPartnerIdOrderByPlacedAtDesc(partnerId);
        ready.removeIf(o -> o.getDeliveryPartnerId() != null);
        mine.addAll(ready);
        return mine.stream().distinct().toList();
    }

    @Transactional
    public FoodOrder acceptDelivery(Long partnerId, Long orderId, String otp) {
        FoodOrder order = orderRepo.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (order.getDeliveryPartnerId() != null && !order.getDeliveryPartnerId().equals(partnerId)) {
            throw new IllegalStateException("Order already assigned to another partner");
        }
        if (Boolean.TRUE.equals(order.getPickupOtpUsed()) || order.getStatus() != OrderStatus.READY) {
            throw new IllegalStateException("Order is not ready for pickup or OTP already used");
        }
        if (otp == null || !otp.equals(order.getPickupOtp())) {
            throw new IllegalArgumentException("Invalid pickup OTP");
        }
        order.setPickupOtpUsed(true);
        order.setDeliveryPartnerId(partnerId);
        order.setStatus(OrderStatus.OUT_FOR_DELIVERY);
        order.setPickedUpAt(LocalDateTime.now());
        return orderRepo.save(order);
    }

    @Transactional
    public FoodOrder updateDeliveryStatus(Long partnerId, Long orderId, OrderStatus status, String otp) {
        FoodOrder order = orderRepo.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (order.getDeliveryPartnerId() == null || !order.getDeliveryPartnerId().equals(partnerId)) {
            throw new IllegalArgumentException("Not assigned to you");
        }
        if (status != OrderStatus.OUT_FOR_DELIVERY && status != OrderStatus.DELIVERED) {
            throw new IllegalArgumentException("Invalid delivery status");
        }
        if (status == OrderStatus.DELIVERED) {
            if (Boolean.TRUE.equals(order.getDeliveryOtpUsed()) || order.getStatus() == OrderStatus.DELIVERED) {
                throw new IllegalStateException("Order already delivered or OTP already used");
            }
            if (otp == null || !otp.equals(order.getDeliveryOtp())) {
                throw new IllegalArgumentException("Invalid delivery OTP");
            }
            order.setDeliveryOtpUsed(true);
            order.setStatus(OrderStatus.DELIVERED);
            order.setDeliveredAt(LocalDateTime.now());
            awardFlashPoints(order);
        } else {
            order.setStatus(status);
        }
        return orderRepo.save(order);
    }

    @Transactional
    public FoodOrder updateRiderLocation(Long partnerId, Long orderId, Double lat, Double lng) {
        FoodOrder order = orderRepo.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (order.getDeliveryPartnerId() == null || !order.getDeliveryPartnerId().equals(partnerId)) {
            throw new IllegalArgumentException("Not assigned to you");
        }
        order.setRiderLat(lat);
        order.setRiderLng(lng);
        order.setRiderLocationUpdatedAt(LocalDateTime.now());
        return orderRepo.save(order);
    }

    private void allocateSmartRider(FoodOrder order) {
        List<User> riders = userRepo.findByRole(Role.DELIVERY_PARTNER).stream()
                .filter(r -> !Boolean.FALSE.equals(r.getAvailable()))
                .toList();
        if (riders.isEmpty()) return;
        User bestRider = riders.stream()
                .min(Comparator.comparingLong(r ->
                        orderRepo.findByDeliveryPartnerIdOrderByPlacedAtDesc(r.getId()).stream()
                                .filter(o -> o.getStatus() == OrderStatus.OUT_FOR_DELIVERY || o.getStatus() == OrderStatus.READY)
                                .count()))
                .orElse(null);
        if (bestRider != null) {
            order.setDeliveryPartnerId(bestRider.getId());
        }
    }

    private void awardFlashPoints(FoodOrder order) {
        userRepo.findById(order.getCustomerId()).ifPresent(customer -> {
            int earned = Math.max(5, order.getTotal() != null ? order.getTotal().intValue() / 10 : 5);
            int current = customer.getFlashPoints() != null ? customer.getFlashPoints() : 0;
            customer.setFlashPoints(current + earned);
            userRepo.save(customer);
        });
    }

    public long deliveredCount(Long partnerId) {
        return orderRepo.findByDeliveryPartnerIdOrderByPlacedAtDesc(partnerId).stream()
                .filter(o -> o.getStatus() == OrderStatus.DELIVERED).count();
    }

    public LocalDate today() {
        return LocalDate.now();
    }
}
