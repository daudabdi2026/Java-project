package Event_Management_System.Service;

import Event_Management_System.DTO.RequestDTO.TicketUpdateRequest;
import Event_Management_System.DTO.ResponseDTO.TicketResponse;
import Event_Management_System.DTO.RequestDTO.TicketPurchaseRequest;
import Event_Management_System.DTO.RequestDTO.TicketRequest;
import Event_Management_System.DTO.ResponseDTO.TicketResponseDTO;
import Event_Management_System.Entity.Event;
import Event_Management_System.Entity.Payment;
import Event_Management_System.Entity.Ticket;
import Event_Management_System.Entity.TicketTier;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.EventRepository;
import Event_Management_System.Repository.PaymentRepository;
import Event_Management_System.Repository.TicketRepository;
import Event_Management_System.Repository.TicketTierRepository;
import Event_Management_System.Repository.UserRepository;
import Event_Management_System.Util.QrCodeUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class TicketService {
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final PaymentRepository paymentRepository;
    private final TicketTierRepository ticketTierRepository;
    private final QrCodeUtil qrCodeUtil;

    private TicketResponse mapToResponse(Ticket ticket) {

        TicketResponse dto = new TicketResponse();

        dto.setTicketId(ticket.getTicketId());
        dto.setTicketType(ticket.getTier().getTierName());
        dto.setPrice(ticket.getTier().getPrice());
        dto.setQrCode(ticket.getQrCode());
        dto.setStatus(ticket.getStatus());
        dto.setUserId(ticket.getUser().getUserId());
        dto.setEventId(ticket.getEvent().getEventId());
        dto.setTierId(ticket.getTier() != null ? ticket.getTier().getTierId() : null);

        return dto;
    }

    public List<TicketResponse> getAllTickets() {
        return ticketRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public TicketResponse getTicketById(Long id) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Ticket not found with id: " + id));

        return mapToResponse(ticket);
    }

    public TicketResponse createTicket(TicketRequest dto) {

        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() ->
                        new NotFoundException("User not found with id: " + dto.getUserId()));

        Event event = eventRepository.findById(dto.getEventId())
                .orElseThrow(() ->
                        new NotFoundException("Event not found with id: " + dto.getEventId()));

        TicketTier tier = ticketTierRepository.findByIdForUpdate(dto.getTierId())
                .orElseThrow(() ->
                        new NotFoundException("Ticket tier not found with id: " + dto.getTierId()));

        if (!tier.getEvent().getEventId().equals(event.getEventId())) {
            throw new IllegalStateException("That ticket tier does not belong to this event");
        }

        long tierSold = ticketRepository.findByEventEventId(event.getEventId())
                .stream()
                .filter(t -> t.getTier() != null && t.getTier().getTierId().equals(tier.getTierId()))
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .count();
        if (tierSold >= tier.getQuantity()) {
            throw new IllegalStateException("This ticket tier is sold out: " + tier.getTierName());
        }

        long seatsSold = ticketRepository.findByEventEventId(event.getEventId())
                .stream()
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .count();
        if (seatsSold >= event.getCapacity()) {
            throw new IllegalStateException("This event is sold out, no more tickets can be created");
        }

        Ticket ticket = new Ticket();
        ticket.setUser(user);
        ticket.setEvent(event);
        ticket.setTier(tier);
        ticket.setQrCode(qrCodeUtil.generateQrCode());
        ticket.setStatus(dto.getStatus());
        Ticket savedTicket = ticketRepository.save(ticket);

        return mapToResponse(savedTicket);
    }

    public TicketResponse updateTicket(Long id, TicketUpdateRequest dto) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Ticket not found with id: " + id));

        ticket.setQrCode(dto.getQrCode());
        ticket.setStatus(dto.getStatus());

        return mapToResponse(ticketRepository.save(ticket));
    }

    public void deleteTicket(Long id) {

        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Ticket not found with id: " + id));

        ticketRepository.delete(ticket);
    }

    public TicketResponseDTO purchaseTicket(TicketPurchaseRequest dto, Long currentUserId) {

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() ->
                        new NotFoundException("User not found with id: " + currentUserId));

        TicketTier tier = ticketTierRepository.findByIdForUpdate(dto.getTierId())
                .orElseThrow(() ->
                        new NotFoundException("Ticket tier not found with id: " + dto.getTierId()));

        Event event = tier.getEvent();

        long tierSold = ticketRepository.findByEventEventId(event.getEventId())
                .stream()
                .filter(t -> t.getTier() != null && t.getTier().getTierId().equals(tier.getTierId()))
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .count();
        if (tierSold >= tier.getQuantity()) {
            throw new IllegalStateException("This ticket tier is sold out: " + tier.getTierName());
        }

        long seatsSold = ticketRepository.findByEventEventId(event.getEventId())
                .stream()
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .count();
        if (seatsSold >= event.getCapacity()) {
            throw new IllegalStateException("This event is sold out");
        }

        Ticket ticket = new Ticket();
        ticket.setUser(user);
        ticket.setEvent(event);
        ticket.setTier(tier);

        ticket.setQrCode(qrCodeUtil.generateQrCode());
        ticket.setStatus("PAID");
        Ticket savedTicket = ticketRepository.save(ticket);

        Payment payment = new Payment();
        payment.setUser(user);
        payment.setTicket(savedTicket);
        payment.setAmount(savedTicket.getTier().getPrice());
        payment.setPaymentMethod(dto.getPaymentMethod());
        payment.setStatus("PAID");
        Payment savedPayment = paymentRepository.save(payment);

        return toTicketResponseDTO(savedTicket, savedPayment);
    }

    private TicketResponseDTO toTicketResponseDTO(Ticket savedTicket, Payment savedPayment) {
        TicketResponseDTO response = new TicketResponseDTO();
        response.setTicketId(savedTicket.getTicketId());
        response.setTicketType(savedTicket.getTier().getTierName());
        response.setPrice(savedTicket.getTier().getPrice());
        response.setQrCode(savedTicket.getQrCode());
        response.setStatus(savedTicket.getStatus());
        response.setUserId(savedTicket.getUser().getUserId());
        response.setEventId(savedTicket.getEvent().getEventId());
        response.setTierId(savedTicket.getTier() != null ? savedTicket.getTier().getTierId() : null);
        response.setPaymentId(savedPayment.getPaymentId());
        response.setPaymentMethod(savedPayment.getPaymentMethod());
        return response;
    }

    public TicketResponse validateTicket(String qrCode) {

        Ticket ticket = ticketRepository.findByQrCode(qrCode)
                .orElseThrow(() -> new NotFoundException("Invalid QR code, ticket not found"));

        if (!"PAID".equalsIgnoreCase(ticket.getStatus())) {
            throw new IllegalStateException("Ticket is not valid, current status: " + ticket.getStatus());
        }

        return mapToResponse(ticket);
    }

    public List<TicketResponse> getTicketsByUser(Long userId) {
        return ticketRepository.findByUserUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<TicketResponse> getTicketsByStatus(String status) {
        return ticketRepository.findByStatus(status)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }
}
