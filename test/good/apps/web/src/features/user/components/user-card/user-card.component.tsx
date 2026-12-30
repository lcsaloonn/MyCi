import { UserAvatar } from "../../../../shared/components/user-avatar/user-avatar.component";
import { UserCardName } from "./user-card-name.component";

export const UserCard = (props: { query: unknown }) => [
	UserCardName(props),
	UserAvatar(),
];
