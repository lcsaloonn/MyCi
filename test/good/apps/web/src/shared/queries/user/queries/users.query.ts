import { findUsers } from "../../../services/user.service";

export const usersQuery = { queryKey: ["users"], queryFn: findUsers };
