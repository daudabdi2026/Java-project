package Event_Management_System.Controller;

import Event_Management_System.DTO.RequestDTO.TicketUpdateRequest;
import Event_Management_System.DTO.ResponseDTO.TicketResponse;
import Event_Management_System.DTO.RequestDTO.TicketPurchaseRequest;
import Event_Management_System.DTO.RequestDTO.TicketRequest;
import Event_Management_System.DTO.ResponseDTO.TicketResponseDTO;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.UserRepository;
import Event_Management_System.Service.TicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/tickets")
public class TicketController {
    private final TicketService ticketService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TicketResponse> createTicket(@Valid @RequestBody TicketRequest dto) {
        return ResponseEntity.ok(ticketService.createTicket(dto));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<TicketResponse>> getAllTickets() {
        return ResponseEntity.ok(ticketService.getAllTickets());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<TicketResponse> getTicketById(@PathVariable Long id, Authentication authentication) {
        TicketResponse ticket = ticketService.getTicketById(id);
        assertOwnerOrAdmin(ticket.getUserId(), authentication);
        return ResponseEntity.ok(ticket);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TicketResponse> updateTicket(@PathVariable Long id,
                                                  @Valid @RequestBody TicketUpdateRequest dto) {
        return ResponseEntity.ok(ticketService.updateTicket(id, dto));
    }

    private void assertOwnerOrAdmin(Long ticketOwnerUserId, Authentication authentication) {
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (isAdmin) {
            return;
        }
        User currentUser = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Logged-in user not found"));
        if (!currentUser.getUserId().equals(ticketOwnerUserId)) {
            throw new AccessDeniedException("You can only access your own tickets");
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> deleteTicket(@PathVariable Long id) {
        ticketService.deleteTicket(id);
        return ResponseEntity.ok("Ticket deleted successfully");
    }

    @PostMapping("/buy")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<TicketResponseDTO> buyTicket(@Valid @RequestBody TicketPurchaseRequest dto,
                                                         Authentication authentication) {
        User currentUser = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Logged-in user not found"));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ticketService.purchaseTicket(dto, currentUser.getUserId()));
    }

    @GetMapping("/validate/{qrCode}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<TicketResponse> validateTicket(@PathVariable String qrCode) {
        return ResponseEntity.ok(ticketService.validateTicket(qrCode));
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<List<TicketResponse>> getMyTickets(Authentication authentication) {
        User currentUser = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Logged-in user not found"));
        return ResponseEntity.ok(ticketService.getTicketsByUser(currentUser.getUserId()));
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<TicketResponse>> getTicketsByStatus(@PathVariable String status) {
        return ResponseEntity.ok(ticketService.getTicketsByStatus(status));
    }

}
