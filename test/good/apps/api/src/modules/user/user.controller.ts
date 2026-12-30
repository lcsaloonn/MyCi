import { findUsers } from "./services/find-users.service";
import { userQuerySchema } from "./user.schema";

export const findUsersController = (query: unknown) =>
	findUsers(userQuerySchema(query));
