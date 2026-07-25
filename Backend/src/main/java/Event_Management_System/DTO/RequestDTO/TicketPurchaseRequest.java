package Event_Management_System.DTO.RequestDTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TicketPurchaseRequest {

    @NotNull(message = "Ticket tier is required")
    private Long tierId;

    @NotBlank(message = "PaymentMethod is required")
    private String paymentMethod;
}
