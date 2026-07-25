package Event_Management_System.Service;

import Event_Management_System.DTO.RequestDTO.AttendanceRequest;
import Event_Management_System.DTO.ResponseDTO.AttendanceResponse;
import Event_Management_System.Entity.Attendence;
import Event_Management_System.Entity.Ticket;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.AttendenceRepository;
import Event_Management_System.Repository.TicketRepository;
import Event_Management_System.Repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AttendenceService {
    private final AttendenceRepository attendanceRepository;
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;

    private AttendanceResponse mapToResponse(Attendence attendance) {

        AttendanceResponse response = new AttendanceResponse();

        response.setAttendanceId(attendance.getAttendanceId());
        response.setStatus(attendance.getStatus());
        response.setCheckInTime(attendance.getCheckInTime());
        response.setUserId(attendance.getUser().getUserId());
        response.setTicketId(attendance.getTicket().getTicketId());

        return response;
    }

    public List<AttendanceResponse> getAllAttendance() {
        return attendanceRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public AttendanceResponse getAttendanceById(Long id) {

        Attendence attendance = attendanceRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Attendance not found with id: " + id));

        return mapToResponse(attendance);
    }

    public AttendanceResponse createAttendance(AttendanceRequest dto) {

        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() ->
                        new NotFoundException("User not found with id: " + dto.getUserId()));

        Ticket ticket = ticketRepository.findById(dto.getTicketId())
                .orElseThrow(() ->
                        new NotFoundException("Ticket not found with id: " + dto.getTicketId()));

        Attendence attendance = new Attendence();
        attendance.setUser(user);
        attendance.setTicket(ticket);
        attendance.setStatus(dto.getStatus());
        attendance.setCheckInTime(LocalDateTime.now());

        return mapToResponse(attendanceRepository.save(attendance));
    }

    public AttendanceResponse updateAttendance(Long id, AttendanceRequest dto) {

        Attendence attendance = attendanceRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Attendance not found with id: " + id));

        attendance.setStatus(dto.getStatus());

        return mapToResponse(attendanceRepository.save(attendance));
    }

    public void deleteAttendance(Long id) {

        Attendence attendance = attendanceRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Attendance not found with id: " + id));

        attendanceRepository.delete(attendance);
    }

    public AttendanceResponse checkInByQrCode(String qrCode) {

        Ticket ticket = ticketRepository.findByQrCode(qrCode)
                .orElseThrow(() -> new NotFoundException("Invalid QR code, ticket not found"));

        if (!"PAID".equalsIgnoreCase(ticket.getStatus())) {
            throw new IllegalStateException("This ticket cannot be checked in, status: " + ticket.getStatus());
        }

        boolean alreadyCheckedIn = attendanceRepository.findByUserUserId(ticket.getUser().getUserId())
                .stream()
                .anyMatch(a -> a.getTicket().getTicketId().equals(ticket.getTicketId())
                        && "CHECKED_IN".equalsIgnoreCase(a.getStatus()));

        if (alreadyCheckedIn) {
            throw new IllegalStateException("This ticket has already been checked in");
        }

        Attendence attendance = new Attendence();
        attendance.setUser(ticket.getUser());
        attendance.setTicket(ticket);
        attendance.setStatus("CHECKED_IN");
        attendance.setCheckInTime(LocalDateTime.now());

        return mapToResponse(attendanceRepository.save(attendance));
    }

    public List<AttendanceResponse> getAttendanceByStatus(String status) {
        return attendanceRepository.findByStatus(status)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<AttendanceResponse> getMyAttendance(Long userId) {
        return attendanceRepository.findByUserUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }
}
