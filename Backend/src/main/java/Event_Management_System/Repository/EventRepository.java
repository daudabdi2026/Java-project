package Event_Management_System.Repository;

import Event_Management_System.Entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event , Long> {
    List<Event> findByLocation(String location);

    List<Event> findByTitleContainingIgnoreCase(String title);

    List<Event> findByOrganizerUserId(Long userId);
}
