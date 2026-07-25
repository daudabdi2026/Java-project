package Event_Management_System.DTO.ResponseDTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrganizerRevenueDTO {
    private Long organizerId;
    private String organizerName;
    private double totalRevenue;
    private List<EventRevenueDTO> events;
}
