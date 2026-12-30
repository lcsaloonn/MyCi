import { sendMail } from "../../lib/mail.client";

export const requireUser = () => sendMail("admin");
