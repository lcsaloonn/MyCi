import { UserBadge } from "../../../../shared/components/user-badge/user-badge.component";
import { UserCardName } from "./user-card-name.component";

export const UserCard = (props: { query: unknown }) => [
	UserCardName(props),
	UserBadge(),
];
