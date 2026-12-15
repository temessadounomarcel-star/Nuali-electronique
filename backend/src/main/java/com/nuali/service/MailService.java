package com.nuali.service;

import com.nuali.config.AppProperties;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/** Envoi des e-mails transactionnels, en tâche de fond : une panne SMTP ne bloque jamais une commande. */
@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {
    private final JavaMailSender sender;
    private final AppProperties props;

    @Async
    public void envoyer(String destinataire, String sujet, String contenuHtml) {
        if (!props.mail().enabled()) {
            log.info("E-mail désactivé (MAIL_ENABLED=false) : « {} » non envoyé", sujet);
            return;
        }
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(props.mail().from());
            helper.setTo(destinataire);
            helper.setSubject(sujet);
            helper.setText(gabarit(sujet, contenuHtml), true);
            sender.send(message);
        } catch (Exception e) {
            log.warn("Échec de l'envoi de l'e-mail « {} » : {}", sujet, e.getMessage());
        }
    }

    private static String gabarit(String titre, String corps) {
        return """
                <div style="font-family:Arial,Helvetica,sans-serif;background:#f4f6fb;padding:24px">
                  <div style="max-width:560px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e3e8f2">
                    <div style="background:#0b1220;padding:18px 24px;color:#ffffff;font-weight:bold;letter-spacing:2px">
                      NUALI <span style="color:#38bdf8">ELECTRONIQUE</span>
                    </div>
                    <div style="padding:24px;color:#1e293b;font-size:15px;line-height:1.6">
                      <h2 style="margin-top:0;color:#0b1220;font-size:19px">%s</h2>
                      %s
                    </div>
                    <div style="padding:14px 24px;background:#f8fafc;color:#64748b;font-size:12px">
                      Cet e-mail vous a été envoyé automatiquement, merci de ne pas y répondre.
                    </div>
                  </div>
                </div>""".formatted(org.springframework.web.util.HtmlUtils.htmlEscape(titre), corps);
    }
}
