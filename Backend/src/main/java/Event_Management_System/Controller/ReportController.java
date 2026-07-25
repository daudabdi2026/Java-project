package Event_Management_System.Controller;

import Event_Management_System.DTO.ResponseDTO.EventRevenueDTO;
import Event_Management_System.DTO.ResponseDTO.OrganizerRevenueDTO;
import Event_Management_System.Service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/reports")
@PreAuthorize("hasRole('ADMIN')")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/events/{eventId}/revenue")
    public ResponseEntity<EventRevenueDTO> getEventRevenue(@PathVariable Long eventId) {
        return ResponseEntity.ok(reportService.getEventRevenue(eventId));
    }

    @GetMapping("/organizers/{organizerId}/revenue")
    public ResponseEntity<OrganizerRevenueDTO> getOrganizerRevenue(@PathVariable Long organizerId) {
        return ResponseEntity.ok(reportService.getOrganizerRevenue(organizerId));
    }
}
