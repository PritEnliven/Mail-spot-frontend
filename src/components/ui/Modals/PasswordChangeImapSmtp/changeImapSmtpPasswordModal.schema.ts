import { z } from "zod";

export const changeImapSmtpPasswordSchema = z
  .object({
    imapPassword: z.string().min(8, "Password must be at least 8 characters"),
    imapServer: z.string().trim().min(1, "IMAP server is required"),
    imapPort: z
      .number({ error: "IMAP port is required" })
      .min(1, "Port must be between 1 and 65535")
      .max(65535, "Port must be between 1 and 65535"),
    imapSecurityType: z.enum(["tls", "startls", "None"]),
    smtpPassword: z.string(),
    smtpPort: z
      .number({ error: "SMTP port is required" })
      .min(1, "Port must be between 1 and 65535")
      .max(65535, "Port must be between 1 and 65535"),
    smtpSecurityType: z.enum(["tls", "startls", "None"]),
    smtpHost: z.string().trim().min(1, "SMTP server is required"),
  });

export type changeImapSmtpPasswordFormValues = z.infer<typeof changeImapSmtpPasswordSchema>;
