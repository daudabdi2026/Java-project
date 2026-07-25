package Event_Management_System.Controller;

import Event_Management_System.DTO.RequestDTO.EventRequest;
import Event_Management_System.DTO.ResponseDTO.EventResponse;
import Event_Management_System.DTO.ResponseDTO.SeatAvailabilityDTO;
import Event_Management_System.Repository.UserRepository;
import Event_Management_System.Service.EventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/events")
public class EventController {
    private final EventService eventService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EventResponse> createEvent(@Valid @RequestBody EventRequest dto) {
        return ResponseEntity.ok(eventService.createEvent(dto));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<List<EventResponse>> getAllEvents() {
        return ResponseEntity.ok(eventService.getAllEvents());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<EventResponse> getEventById(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.getEventById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<EventResponse> updateEvent(@PathVariable Long id,
                                                @Valid @RequestBody EventRequest dto) {
        return ResponseEntity.ok(eventService.updateEvent(id, dto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> deleteEvent(@PathVariable Long id) {
        eventService.deleteEvent(id);
        return ResponseEntity.ok("Event deleted successfully");
    }

    @GetMapping("/{id}/avai")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<SeatAvailabilityDTO> getSeatAvailability(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.getSeatAvailability(id));
    }

    @GetMapping("/search/location")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<List<EventResponse>> getEventsByLocation(@RequestParam String location) {
        return ResponseEntity.ok(eventService.getEventsByLocation(location));
    }

    @GetMapping("/search/title")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<List<EventResponse>> searchEventsByTitle(@RequestParam String title) {
        return ResponseEntity.ok(eventService.searchEventsByTitle(title));
    }

}
