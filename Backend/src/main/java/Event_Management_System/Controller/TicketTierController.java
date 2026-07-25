package Event_Management_System.Controller;

import Event_Management_System.DTO.RequestDTO.TicketTierRequest;
import Event_Management_System.DTO.ResponseDTO.TicketTierResponse;
import Event_Management_System.Service.TicketTierService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class TicketTierController {

    private final TicketTierService ticketTierService;

    @PostMapping("/api/events/{eventId}/tiers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TicketTierResponse> createTier(@PathVariable Long eventId,
                                                          @Valid @RequestBody TicketTierRequest dto) {
        return ResponseEntity.ok(ticketTierService.createTier(eventId, dto));
    }

    @GetMapping("/api/events/{eventId}/tiers")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<List<TicketTierResponse>> getTiersByEvent(@PathVariable Long eventId) {
        return ResponseEntity.ok(ticketTierService.getTiersByEvent(eventId));
    }

    @PutMapping("/api/tiers/{tierId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TicketTierResponse> updateTier(@PathVariable Long tierId,
                                                          @Valid @RequestBody TicketTierRequest dto) {
        return ResponseEntity.ok(ticketTierService.updateTier(tierId, dto));
    }

    @DeleteMapping("/api/tiers/{tierId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> deleteTier(@PathVariable Long tierId) {
        ticketTierService.deleteTier(tierId);
        return ResponseEntity.ok("Ticket tier deleted successfully");
    }
}
