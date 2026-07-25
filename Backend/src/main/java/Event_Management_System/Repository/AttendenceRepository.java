package Event_Management_System.Repository;

import Event_Management_System.Entity.Attendence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AttendenceRepository extends JpaRepository<Attendence,Long> {
    List<Attendence> findByUserUserId(Long userId);

    List<Attendence> findByStatus(String status);

}
