package Event_Management_System.DTO.RequestDTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TicketRequest {

    @NotNull(message = "Ticket tier is required")
    private Long tierId;

    @NotBlank(message = "Status is required")
    private String status;

    @NotNull(message = "User is required")
    private Long userId;

    @NotNull(message = "Event is required")
    private Long eventId;
}
