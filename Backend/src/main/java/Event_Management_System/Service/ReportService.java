package Event_Management_System.Service;

import Event_Management_System.DTO.ResponseDTO.EventRevenueDTO;
import Event_Management_System.DTO.ResponseDTO.OrganizerRevenueDTO;
import Event_Management_System.Entity.Event;
import Event_Management_System.Entity.Ticket;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.EventRepository;
import Event_Management_System.Repository.TicketRepository;
import Event_Management_System.Repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ReportService {

    private final EventRepository eventRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    public EventRevenueDTO getEventRevenue(Long eventId) {

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new NotFoundException("Event not found with id: " + eventId));

        List<Ticket> validTickets = ticketRepository.findByEventEventId(eventId)
                .stream()
                .filter(t -> !"CANCELLED".equalsIgnoreCase(t.getStatus()))
                .collect(Collectors.toList());

        Map<String, List<Ticket>> byType = validTickets.stream()
                .collect(Collectors.groupingBy(t -> t.getTier().getTierName()));

        List<EventRevenueDTO.TicketTypeRevenue> breakdown = new ArrayList<>();
        for (Map.Entry<String, List<Ticket>> entry : byType.entrySet()) {
            int count = entry.getValue().size();
            double revenue = entry.getValue().stream().mapToDouble(t -> t.getTier().getPrice()).sum();
            breakdown.add(new EventRevenueDTO.TicketTypeRevenue(entry.getKey(), count, revenue));
        }

        EventRevenueDTO dto = new EventRevenueDTO();
        dto.setEventId(event.getEventId());
        dto.setEventTitle(event.getTitle());
        dto.setTicketsSold(validTickets.size());
        dto.setTotalRevenue(validTickets.stream().mapToDouble(t -> t.getTier().getPrice()).sum());
        dto.setBreakdown(breakdown);

        return dto;
    }

    public OrganizerRevenueDTO getOrganizerRevenue(Long organizerId) {

        User organizer = userRepository.findById(organizerId)
                .orElseThrow(() -> new NotFoundException("Organizer not found with id: " + organizerId));

        List<Event> events = eventRepository.findByOrganizerUserId(organizerId);

        List<EventRevenueDTO> eventRevenues = events.stream()
                .map(e -> getEventRevenue(e.getEventId()))
                .collect(Collectors.toList());

        double totalRevenue = eventRevenues.stream()
                .mapToDouble(EventRevenueDTO::getTotalRevenue)
                .sum();

        OrganizerRevenueDTO dto = new OrganizerRevenueDTO();
        dto.setOrganizerId(organizer.getUserId());
        dto.setOrganizerName(organizer.getFullName());
        dto.setTotalRevenue(totalRevenue);
        dto.setEvents(eventRevenues);

        return dto;
    }
}
