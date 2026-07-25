package Event_Management_System.DTO.ResponseDTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EventRevenueDTO {
    private Long eventId;
    private String eventTitle;
    private int ticketsSold;
    private double totalRevenue;
    private List<TicketTypeRevenue> breakdown;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TicketTypeRevenue {
        private String ticketType;
        private int ticketsSold;
        private double revenue;
    }
}
