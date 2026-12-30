// lib/ imports a module
import { toAddress } from "../modules/user/user.helper";

export const sendMail = (to: string) => toAddress(to);
