// a route imports a .schema: validating is the controller's job
import { userQuerySchema } from "./user.schema";

export const userRoutes = { get: [userQuerySchema] };
