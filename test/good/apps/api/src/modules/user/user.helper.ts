import type { User } from "./user.type";

export const toUserResponse = (user: User) => ({ name: user.name });
