import { findUsersController } from "./user.controller";
import { requireUser } from "./user.middleware";

export const userRoutes = { get: [requireUser, findUsersController] };
