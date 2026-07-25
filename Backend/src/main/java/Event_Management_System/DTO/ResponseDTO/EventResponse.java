package Event_Management_System.DTO.ResponseDTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EventResponse {
    private Long eventId;
    private String title;
    private String location;
    private LocalDate eventDate;
    private int capacity;
    private Long organizerId;

    private List<TicketTierResponse> tiers;
}
