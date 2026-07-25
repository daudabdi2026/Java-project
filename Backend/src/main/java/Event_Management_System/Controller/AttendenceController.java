package Event_Management_System.Controller;

import Event_Management_System.DTO.RequestDTO.AttendanceRequest;
import Event_Management_System.DTO.ResponseDTO.AttendanceResponse;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.UserRepository;
import Event_Management_System.Service.AttendenceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/attendence")
@Validated
public class AttendenceController {
    private final  AttendenceService attendenceService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AttendanceResponse> createAttendance(@Valid @RequestBody AttendanceRequest dto) {
        return ResponseEntity.ok(attendenceService.createAttendance(dto));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AttendanceResponse>> getAllAttendance() {
        return ResponseEntity.ok(attendenceService.getAllAttendance());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<AttendanceResponse> getAttendanceById(@PathVariable Long id, Authentication authentication) {
        AttendanceResponse attendance = attendenceService.getAttendanceById(id);
        assertOwnerOrAdmin(attendance.getUserId(), authentication);
        return ResponseEntity.ok(attendance);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AttendanceResponse> updateAttendance(@PathVariable Long id,
                                                          @Valid @RequestBody AttendanceRequest dto) {
        return ResponseEntity.ok(attendenceService.updateAttendance(id, dto));
    }

    private void assertOwnerOrAdmin(Long ownerUserId, Authentication authentication) {
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (isAdmin) {
            return;
        }
        User currentUser = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Logged-in user not found"));
        if (!currentUser.getUserId().equals(ownerUserId)) {
            throw new AccessDeniedException("You can only access your own attendance records");
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> deleteAttendance(@PathVariable Long id) {
        attendenceService.deleteAttendance(id);
        return ResponseEntity.ok("Attendance deleted successfully");
    }

    @PostMapping("/checkin/{qrCode}")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<AttendanceResponse> checkInByQrCode(@PathVariable String qrCode) {
        return ResponseEntity.ok(attendenceService.checkInByQrCode(qrCode));
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AttendanceResponse>> getAttendanceByStatus(@PathVariable String status) {
        return ResponseEntity.ok(attendenceService.getAttendanceByStatus(status));
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('ADMIN','USER')")
    public ResponseEntity<List<AttendanceResponse>> getMyAttendance(Authentication authentication) {
        User currentUser = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new NotFoundException("Logged-in user not found"));
        return ResponseEntity.ok(attendenceService.getMyAttendance(currentUser.getUserId()));
    }

}
