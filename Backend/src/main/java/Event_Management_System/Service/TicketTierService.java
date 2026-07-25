package Event_Management_System.Service;

import Event_Management_System.DTO.RequestDTO.TicketTierRequest;
import Event_Management_System.DTO.ResponseDTO.TicketTierResponse;
import Event_Management_System.Entity.Event;
import Event_Management_System.Entity.TicketTier;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.EventRepository;
import Event_Management_System.Repository.TicketRepository;
import Event_Management_System.Repository.TicketTierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class TicketTierService {

    private final TicketTierRepository ticketTierRepository;
    private final EventRepository eventRepository;
    private final TicketRepository ticketRepository;

    private TicketTierResponse mapToResponse(TicketTier tier) {

        long sold = countSold(tier);

        TicketTierResponse dto = new TicketTierResponse();
        dto.setTierId(tier.getTierId());
        dto.setTierName(tier.getTierName());
        dto.setPrice(tier.getPrice());
        dto.setQuantity(tier.getQuantity());
        dto.setSold((int) sold);
        dto.setAvailable(tier.getQuantity() - (int) sold);
        dto.setEventId(tier.getEvent().getEventId());

        return dto;
    }

    public TicketTierResponse createTier(Long eventId, TicketTierRequest dto) {

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new NotFoundException("Event not found with id: " + eventId));

        TicketTier tier = new TicketTier();
        tier.setTierName(dto.getTierName());
        tier.setPrice(dto.getPrice());
        tier.setQuantity(dto.getQuantity());
        tier.setEvent(event);

        return mapToResponse(ticketTierRepository.save(tier));
    }

    public List<TicketTierResponse> getTiersByEvent(Long eventId) {
        return ticketTierRepository.findByEventEventId(eventId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public TicketTierResponse updateTier(Long tierId, TicketTierRequest dto) {

        TicketTier tier = ticketTierRepository.findById(tierId)
                .orElseThrow(() -> new NotFoundException("Ticket tier not found with id: " + tierId));

        long sold = countSold(tier);
        if (dto.getQuantity() < sold) {
            throw new IllegalStateException(
                    "Cannot set quantity to " + dto.getQuantity() + ": " + sold +
                            " ticket(s) have already been sold for this tier");
        }

        tier.setTierName(dto.getTierName());
        tier.setPrice(dto.getPrice());
        tier.setQuantity(dto.getQuantity());

        return mapToResponse(ticketTierRepository.save(tier));
    }

    public void deleteTier(Long tierId) {

        TicketTier tier = ticketTierRepository.findById(tierId)
                .orElseThrow(() -> new NotFoundException("Ticket tier not found with id: " + tierId));

        long sold = countSold(tier);
        if (sold > 0) {
            throw new IllegalStateException(
                    "Cannot delete tier '" + tier.getTierName() + "': " + sold +
                            " ticket(s) are already linked to it. Cancel or reassign those tickets first.");
        }

        ticketTierRepository.delete(tier);
    }

    private long countSold(TicketTier tier) {
        return ticketRepository.findByEventEventId(tier.getEvent().getEventId())
                .stream()
                .filter(t -> t.getTier() != null && t.getTier().getTierId().equals(tier.getTierId()))
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .count();
    }
}
