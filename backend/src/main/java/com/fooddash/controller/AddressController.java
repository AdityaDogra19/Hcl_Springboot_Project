package com.fooddash.controller;

import com.fooddash.controller.dto.AddressRequest;
import com.fooddash.domain.Address;
import com.fooddash.domain.AddressRepository;
import com.fooddash.service.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
@PreAuthorize("hasRole('CUSTOMER')")
public class AddressController {

    private final AddressRepository addressRepo;
    private final CurrentUser currentUser;

    public AddressController(AddressRepository addressRepo, CurrentUser currentUser) {
        this.addressRepo = addressRepo;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<Address> list() {
        return addressRepo.findByCustomerId(currentUser.id());
    }

    @PostMapping
    public Address create(@Valid @RequestBody AddressRequest req) {
        Address a = new Address();
        a.setCustomerId(currentUser.id());
        apply(a, req);
        return addressRepo.save(a);
    }

    @PutMapping("/{id}")
    public Address update(@PathVariable Long id, @Valid @RequestBody AddressRequest req) {
        Address a = owned(id);
        apply(a, req);
        return addressRepo.save(a);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        addressRepo.delete(owned(id));
    }

    private Address owned(Long id) {
        Address a = addressRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Address not found"));
        if (!a.getCustomerId().equals(currentUser.id())) {
            throw new IllegalArgumentException("Not your address");
        }
        return a;
    }

    private void apply(Address a, AddressRequest req) {
        a.setLabel(req.label());
        a.setFullAddress(req.fullAddress());
        a.setCity(req.city());
        a.setPincode(req.pincode());
        a.setIsDefault(Boolean.TRUE.equals(req.isDefault()));
    }
}
