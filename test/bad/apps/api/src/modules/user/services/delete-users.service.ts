// the ORM outside a repository
import { sql } from "drizzle-orm";

export const deleteUsers = () => sql`delete from users`;
