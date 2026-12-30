// a client outside lib/
import { env } from "../../shared/config/env.config";

export const callMail = () => env.mailUrl;
