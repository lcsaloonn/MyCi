import { usersQuery } from "../../../shared/queries/user/queries/users.query";
import { UserCard } from "../components/user-card/user-card.component";

export const UserListView = () => UserCard({ query: usersQuery });
