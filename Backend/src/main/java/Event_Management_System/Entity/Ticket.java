package Event_Management_System.Entity;
import jakarta.persistence.*;
import lombok.*;
@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "tickets")
public class Ticket {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long ticketId;

        @Column(unique = true)
        private String qrCode;

        @Column(nullable = false)
        private String status;

        @ManyToOne
        @JoinColumn(name = "user_id")
        private User user;

        @ManyToOne
        @JoinColumn(name = "event_id")
        private Event event;

        @ManyToOne
        @JoinColumn(name = "tier_id", nullable = false)
        private TicketTier tier;
}
