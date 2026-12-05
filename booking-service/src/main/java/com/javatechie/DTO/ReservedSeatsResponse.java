package com.javatechie.DTO;

import java.util.List;

public record ReservedSeatsResponse(String showId,
                                    List<String> reservedSeatIds) {
}
