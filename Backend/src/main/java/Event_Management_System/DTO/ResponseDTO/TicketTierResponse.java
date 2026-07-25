package Event_Management_System.DTO.ResponseDTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TicketTierResponse {
    private Long tierId;
    private String tierName;
    private double price;
    private int quantity;
    private int sold;
    private int available;
    private Long eventId;
}
