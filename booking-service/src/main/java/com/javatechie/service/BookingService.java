package com.javatechie.service;

import com.javatechie.entity.Booking;
import com.javatechie.events.BookingCreatedEvent;
import com.javatechie.messaging.BookingEventProducer;
import com.javatechie.repository.BookingRepository;
import com.javatechie.request.BookingRequest;
import com.javatechie.response.BookingResponse;
import com.javatechie.utils.mapper.EntityToBookingResponseMapper;
import com.javatechie.utils.mapper.BookingRequestToEntityMapper;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import com.javatechie.DTO.ReservedSeatsResponse;
import java.util.List;
import java.util.LinkedHashSet;
import java.util.Set;




@Service

public class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private final BookingRepository bookingRepository;

    private final BookingEventProducer bookingEventProducer;

    public BookingService(BookingRepository bookingRepository, BookingEventProducer bookingEventProducer) {
        this.bookingEventProducer = bookingEventProducer;
        this.bookingRepository = bookingRepository;
    }

    /**
     * Reserves seats for a given show and user.
     * Validates the request, maps it to an entity, persists it and returns a response DTO.
     *
     * @param request the seat reservation request
     * @return SeatReserveResponse containing reservation details
     * @throws IllegalArgumentException if the request is invalid
     */

    public BookingResponse bookSeats(BookingRequest request) {

        log.info("Booking seats for user {} for show {}", request.userId(), request.showId());

        // Map request -> entity
        var reservationEntity = BookingRequestToEntityMapper.map(request);

        // Persist and map to response
        var savedReservation = bookingRepository.save(reservationEntity);

        // Publish booking created event
        var bookingCreatedEvent = buildBookingCreateEvents(savedReservation);
        bookingEventProducer.publishBookingEvents(bookingCreatedEvent);

        var response = EntityToBookingResponseMapper.map(savedReservation);

        log.info("Seats confirmed with reservation id {}", response.reservationId());
        return response;
    }

    private BookingCreatedEvent buildBookingCreateEvents(Booking savedReservation) {
        return new BookingCreatedEvent(savedReservation.getBookingCode(), savedReservation.getUserId(), savedReservation.getShowId(), savedReservation.getSeatIds(), savedReservation.getAmount());
    }


    public void handleBookingOnSeatReservationFailure(String bookingId) {
        log.info("BookingService:: Handling booking failure for bookingId {}", bookingId);
        var bookingDetails=bookingRepository.findByBookingCode(bookingId);
        if(bookingDetails!=null){
            bookingDetails.setStatus("FAILED");
            bookingRepository.save(bookingDetails);
            log.info("BookingService:: Booking marked as FAILED for bookingId {}", bookingId);
        }else{
            log.warn("BookingService:: No booking found with bookingId {}", bookingId);
        }

    }

    public void confirmBooking(String bookingId) {
        log.info("BookingService:: Confirming booking for bookingId {}", bookingId);
        var bookingDetails = bookingRepository.findByBookingCode(bookingId);
        if (bookingDetails != null) {
            bookingDetails.setStatus("CONFIRMED");
            bookingRepository.save(bookingDetails);
            log.info("BookingService:: Booking marked as CONFIRMED for bookingId {}", bookingId);
        } else {
            log.warn("BookingService:: No booking found with bookingId {}", bookingId);
        }
    }

    public BookingResponse getBooking(String bookingCode) {
        var booking = bookingRepository.findByBookingCode(bookingCode);
        if (booking == null) {
            return null;
        }
        return EntityToBookingResponseMapper.map(booking);
    }

    public ReservedSeatsResponse getReservedSeats(String showId) {

        log.info("Getting reserved seats for show {}", showId);

        // Status that make seats unavailable
        List<String> statuses = List.of("PENDING", "CONFIRMED");

        // Retrieve bookings for this show
        List<Booking> bookings =
                bookingRepository.findByShowIdAndStatusIn(
                        showId,
                        statuses
                );

        // Collect all reserved seat IDs without duplicates
        Set<String> reservedSeats = new LinkedHashSet<>();

        for (Booking booking : bookings) {
            if (booking.getSeatIds() != null) {
                reservedSeats.addAll(booking.getSeatIds());
            }
        }

        log.info(
                "Found {} reserved seats for show {}",
                reservedSeats.size(),
                showId
        );

        return new ReservedSeatsResponse(
                showId,
                List.copyOf(reservedSeats)
        );
    }
}
