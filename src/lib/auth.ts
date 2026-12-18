import { create } from 'zustand';

export type UserRole = 'student' | 'tutor' | 'organizer';

interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  avatar?: string;
  bio?: string;
  subjects?: string[];
  points: number;
}

interface Account extends User {
  password: string;
}

interface AuthState {
  user: User | null;
  accounts: Account[];
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, role: UserRole) => Promise<boolean>;
  logout: () => void;
}

const USERS: Account[] = [
  { 
    id: '1',
    email: 'student@demo.com',
    password: 'Demo@123',
    role: 'student' as const, 
    name: 'Anu',
    avatar: 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=150',
    bio: 'Junior studying Computer Science',
    subjects: ['Mathematics', 'Computer Science'],
    points: 120
  },
  { 
    id: '2',
    email: 'dinesh@edu.com', 
    password: 'dinesh@8892', 
    role: 'tutor' as const, 
    name: 'Dinesh',
    avatar: 'https://images.pexels.com/photos/762020/pexels-photo-762020.jpeg?auto=compress&cs=tinysrgb&w=150',
    bio: 'PhD candidate in Physics with 3 years of teaching experience',
    subjects: ['Physics', 'Mathematics'],
    points: 450
  },
  { 
    id: '3',
    email: 'rogan@edu.com', 
    password: 'rogan@8892', 
    role: 'organizer' as const, 
    name: 'Rogan',
    avatar: 'https://images.pexels.com/photos/3785079/pexels-photo-3785079.jpeg?auto=compress&cs=tinysrgb&w=150',
    bio: 'Education platform organizer with 5+ years experience',
    subjects: ['Business', 'Economics'],
    points: 320
  }
];

const ACCOUNTS_STORAGE_KEY = 'educonnect-demo-accounts';

function loadAccounts(): Account[] {
  try {
    const stored = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!stored) return USERS;
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new Error('Stored accounts are not a list');
    return [...USERS, ...parsed.filter((account: Account) =>
      !USERS.some(user => user.email.toLowerCase() === account.email?.toLowerCase())
    )];
  } catch (error) {
    console.error('Unable to load demo accounts:', error);
    return USERS;
  }
}

function saveAccounts(accounts: Account[]): void {
  localStorage.setItem(
    ACCOUNTS_STORAGE_KEY,
    JSON.stringify(accounts.filter(account => !USERS.some(user => user.id === account.id))),
  );
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  accounts: loadAccounts(),
  login: async (email: string, password: string) => {
    const user = get().accounts.find(
      account => account.email.toLowerCase() === email.trim().toLowerCase() && account.password === password,
    );
    if (user) {
      const { id, email: userEmail, role, name, avatar, bio, subjects, points } = user;
      const userWithoutPassword: User = { id, email: userEmail, role, name, avatar, bio, subjects, points };
      set({ user: userWithoutPassword });
      return true;
    }
    return false;
  },
  register: async (name: string, email: string, password: string, role: UserRole) => {
    const accounts = get().accounts;
    if (accounts.some(account => account.email.toLowerCase() === email.trim().toLowerCase())) {
      return false;
    }

    const account: Account = {
      id: `user-${crypto.randomUUID()}`,
      name: name.trim(),
      email: email.trim(),
      password,
      role,
      points: 0,
    };
    const nextAccounts = [...accounts, account];
    saveAccounts(nextAccounts);
    set({ accounts: nextAccounts });
    return true;
  },
  logout: () => set({ user: null }),
}));