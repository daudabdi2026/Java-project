package Event_Management_System.Service;

import Event_Management_System.DTO.RequestDTO.EventRequest;
import Event_Management_System.DTO.RequestDTO.TicketTierRequest;
import Event_Management_System.DTO.ResponseDTO.EventResponse;
import Event_Management_System.DTO.ResponseDTO.SeatAvailabilityDTO;
import Event_Management_System.DTO.ResponseDTO.TicketTierResponse;
import Event_Management_System.Entity.Event;
import Event_Management_System.Entity.Ticket;
import Event_Management_System.Entity.TicketTier;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.EventRepository;
import Event_Management_System.Repository.PaymentRepository;
import Event_Management_System.Repository.TicketRepository;
import Event_Management_System.Repository.TicketTierRepository;
import Event_Management_System.Repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class EventService {
    private final EventRepository eventRepository;

    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;
    private final PaymentRepository paymentRepository;
    private final TicketTierRepository ticketTierRepository;

    private TicketTierResponse mapTierToResponse(TicketTier tier, List<Ticket> eventTickets) {

        long sold = eventTickets.stream()
                .filter(t -> t.getTier() != null && t.getTier().getTierId().equals(tier.getTierId()))
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .count();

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

    private EventResponse mapToResponse(Event event) {

        EventResponse dto = new EventResponse();

        dto.setEventId(event.getEventId());
        dto.setTitle(event.getTitle());
        dto.setLocation(event.getLocation());
        dto.setEventDate(event.getEventDate());
        dto.setCapacity(event.getCapacity());
        dto.setOrganizerId(event.getOrganizer().getUserId());

        List<TicketTier> tiers = ticketTierRepository.findByEventEventId(event.getEventId());
        List<Ticket> eventTickets = ticketRepository.findByEventEventId(event.getEventId());
        dto.setTiers(tiers.stream()
                .map(t -> mapTierToResponse(t, eventTickets))
                .collect(Collectors.toList()));

        return dto;
    }

    public List<EventResponse> getAllEvents() {
        return eventRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public EventResponse getEventById(Long id) {

        Event event = eventRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Event not found with id: " + id));

        return mapToResponse(event);
    }

    public EventResponse createEvent(EventRequest dto) {

        User organizer = userRepository.findById(dto.getOrganizerId())
                .orElseThrow(() ->
                        new NotFoundException("Organizer not found with id: " + dto.getOrganizerId()));

        Event event = new Event();
        event.setTitle(dto.getTitle());
        event.setLocation(dto.getLocation());
        event.setEventDate(dto.getEventDate());
        event.setCapacity(dto.getCapacity());
        event.setOrganizer(organizer);

        Event savedEvent = eventRepository.save(event);

        if (dto.getTiers() != null) {
            for (TicketTierRequest tierDto : dto.getTiers()) {
                TicketTier tier = new TicketTier();
                tier.setTierName(tierDto.getTierName());
                tier.setPrice(tierDto.getPrice());
                tier.setQuantity(tierDto.getQuantity());
                tier.setEvent(savedEvent);
                ticketTierRepository.save(tier);
            }
        }

        return mapToResponse(savedEvent);
    }

    public EventResponse updateEvent(Long id, EventRequest dto) {

        Event event = eventRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Event not found with id: " + id));

        event.setTitle(dto.getTitle());
        event.setLocation(dto.getLocation());
        event.setEventDate(dto.getEventDate());
        event.setCapacity(dto.getCapacity());

        return mapToResponse(eventRepository.save(event));
    }

    public void deleteEvent(Long id) {

        Event event = eventRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Event not found with id: " + id));

        eventRepository.delete(event);
    }

    public SeatAvailabilityDTO getSeatAvailability(Long eventId) {

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new NotFoundException("Event not found with id: " + eventId));

        long seatsSold = ticketRepository.findByEventEventId(eventId)
                .stream()
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .count();

        SeatAvailabilityDTO dto = new SeatAvailabilityDTO();
        dto.setEventId(event.getEventId());
        dto.setEventTitle(event.getTitle());
        dto.setCapacity(event.getCapacity());
        dto.setSeatsSold((int) seatsSold);
        dto.setSeatsAvailable(event.getCapacity() - (int) seatsSold);

        return dto;
    }

    public List<EventResponse> getEventsByLocation(String location) {
        return eventRepository.findByLocation(location)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<EventResponse> searchEventsByTitle(String title) {
        return eventRepository.findByTitleContainingIgnoreCase(title)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

}
