package Event_Management_System.Service;

import Event_Management_System.DTO.RequestDTO.PaymentRequest;
import Event_Management_System.DTO.ResponseDTO.PaymentResponse;
import Event_Management_System.Entity.Payment;
import Event_Management_System.Entity.Ticket;
import Event_Management_System.Entity.User;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Exceptions.NotFoundException;
import Event_Management_System.Repository.PaymentRepository;
import Event_Management_System.Repository.TicketRepository;
import Event_Management_System.Repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class PaymentService {
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;

    private PaymentResponse mapToResponse(Payment payment) {

        PaymentResponse dto = new PaymentResponse();

        dto.setPaymentId(payment.getPaymentId());
        dto.setAmount(payment.getAmount());
        dto.setPaymentMethod(payment.getPaymentMethod());
        dto.setStatus(payment.getStatus());
        dto.setUserId(payment.getUser().getUserId());
        dto.setTicketId(payment.getTicket().getTicketId());

        return dto;
    }

    public List<PaymentResponse> getAllPayments() {
        return paymentRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public PaymentResponse getPaymentById(Long id) {

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Payment not found with id: " + id));

        return mapToResponse(payment);
    }

    private void assertAmountMatchesTier(double amount, Ticket ticket) {
        double expectedAmount = ticket.getTier().getPrice();
        if (Math.abs(amount - expectedAmount) > 0.01) {
            throw new IllegalStateException(
                    "Amount " + amount + " does not match this ticket's tier price ("
                            + expectedAmount + ")");
        }
    }

    public PaymentResponse createPayment(PaymentRequest dto) {

        User user = userRepository.findById(dto.getUserId())
                .orElseThrow(() ->
                        new NotFoundException("User not found with id: " + dto.getUserId()));

        Ticket ticket = ticketRepository.findById(dto.getTicketId())
                .orElseThrow(() ->
                        new NotFoundException("Ticket not found with id: " + dto.getTicketId()));

        assertAmountMatchesTier(dto.getAmount(), ticket);

        Payment payment = new Payment();
        payment.setUser(user);
        payment.setTicket(ticket);
        payment.setAmount(dto.getAmount());
        payment.setPaymentMethod(dto.getPaymentMethod());
        payment.setStatus(dto.getStatus());
        Payment savedPayment = paymentRepository.save(payment);

        if ("PAID".equalsIgnoreCase(dto.getStatus())) {
            ticket.setStatus("PAID");
            ticketRepository.save(ticket);
        }

        return mapToResponse(savedPayment);
    }

    public PaymentResponse updatePayment(Long id, PaymentRequest dto) {

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Payment not found with id: " + id));

        assertAmountMatchesTier(dto.getAmount(), payment.getTicket());

        payment.setAmount(dto.getAmount());
        payment.setPaymentMethod(dto.getPaymentMethod());
        payment.setStatus(dto.getStatus());

        return mapToResponse(paymentRepository.save(payment));
    }

    public void deletePayment(Long id) {

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() ->
                        new NotFoundException("Payment not found with id: " + id));

        paymentRepository.delete(payment);
    }

    public PaymentResponse refundPayment(Long paymentId) {

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new NotFoundException("Payment not found with id: " + paymentId));

        if ("REFUNDED".equalsIgnoreCase(payment.getStatus())) {
            throw new IllegalStateException("This payment has already been refunded");
        }

        payment.setStatus("REFUNDED");
        paymentRepository.save(payment);

        Ticket ticket = payment.getTicket();
        ticket.setStatus("CANCELLED");
        ticketRepository.save(ticket);

        return mapToResponse(payment);
    }

    public Long getPaymentOwnerUserId(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new NotFoundException("Payment not found with id: " + paymentId));
        return payment.getUser().getUserId();
    }

    public List<PaymentResponse> getPaymentsByUser(Long userId) {
        return paymentRepository.findByUserUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<PaymentResponse> getPaymentsByStatus(String status) {
        return paymentRepository.findByStatus(status)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }
}
