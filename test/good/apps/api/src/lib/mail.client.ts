import { env } from "../shared/config/env.config";

export const sendMail = (to: string) =>
	fetch(env.mailUrl, { method: "POST", body: to });
