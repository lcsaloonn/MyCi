import { userTable } from "../../../db/user.db-schema";

export const findMany = (name: string) => [{ name, table: userTable.name }];
