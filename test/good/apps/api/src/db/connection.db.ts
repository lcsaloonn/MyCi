import { env } from "../shared/config/env.config";
import { userTable } from "./user.db-schema";

export const db = { url: env.databaseUrl, tables: [userTable] };
