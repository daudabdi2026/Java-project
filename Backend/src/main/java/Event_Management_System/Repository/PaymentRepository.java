package Event_Management_System.Repository;

import Event_Management_System.Entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment,Long> {
    List<Payment> findByUserUserId(Long userId);

    List<Payment> findByStatus(String status);
}
