package Event_Management_System.DTO.ResponseDTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TicketResponseDTO {

    private Long ticketId;
    private String ticketType;
    private double price;
    private String qrCode;
    private String status;
    private Long userId;
    private Long eventId;
    private Long tierId;

    private Long paymentId;
    private String paymentMethod;
}
