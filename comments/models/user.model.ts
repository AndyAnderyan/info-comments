import { UserRole } from '../dicts/user-role.enum';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}
