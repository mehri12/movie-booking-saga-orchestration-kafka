package com.javatechie.repository;
import com.javatechie.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Booking findByBookingCode(String bookingId);

    List<Booking> findByShowIdAndStatusIn(
            String showId,
            Collection<String> statuses
    );
}
