package Event_Management_System.DTO.ResponseDTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SeatAvailabilityDTO {
    private Long eventId;
    private String eventTitle;
    private int capacity;
    private int seatsSold;
    private int seatsAvailable;
}
