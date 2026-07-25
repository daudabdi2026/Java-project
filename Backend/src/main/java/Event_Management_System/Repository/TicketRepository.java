package Event_Management_System.Repository;

import Event_Management_System.Entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketRepository extends JpaRepository<Ticket,Long> {
    List<Ticket> findByUserUserId(Long userId);

    List<Ticket> findByEventEventId(Long eventId);

    List<Ticket> findByStatus(String status);

    java.util.Optional<Ticket> findByQrCode(String qrCode);

}
