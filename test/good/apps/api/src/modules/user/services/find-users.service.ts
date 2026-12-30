import { sendMail } from "../../../lib/mail.client";
import * as userRepository from "../repositories/user.repository";
import { toUserResponse } from "../user.helper";

export const findUsers = (name: string) => {
	sendMail(name);
	return userRepository.findMany(name).map(toUserResponse);
};
