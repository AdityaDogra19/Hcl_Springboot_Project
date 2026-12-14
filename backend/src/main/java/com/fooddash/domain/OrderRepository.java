package com.fooddash.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<FoodOrder, Long> {
    List<FoodOrder> findByCustomerIdOrderByPlacedAtDesc(Long customerId);
    List<FoodOrder> findByRestaurantIdOrderByPlacedAtDesc(Long restaurantId);
    List<FoodOrder> findByDeliveryPartnerIdOrderByPlacedAtDesc(Long deliveryPartnerId);
    List<FoodOrder> findByStatusOrderByPlacedAtDesc(OrderStatus status);
    List<FoodOrder> findAllByOrderByPlacedAtDesc();
}
