package Event_Management_System.DTO.RequestDTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceRequest {

    @NotBlank(message = "Attendance status is required")
    private String status;

    @NotNull(message = "User is required")
    private Long userId;

    @NotNull(message = "Ticket is required")
    private Long ticketId;
}
