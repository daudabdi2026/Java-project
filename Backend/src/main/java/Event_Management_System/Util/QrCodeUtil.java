package Event_Management_System.Util;

import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class QrCodeUtil {

    public String generateQrCode() {

        return "TICKET-" + UUID.randomUUID();
    }
}
