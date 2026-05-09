export interface User {
    id: number;
    username: string;
    email: string;
    avatar?: string;
    is_online?: boolean;
}

export interface ChatGroup {
    id: number;
    name: string;
    is_private: boolean;
    is_active: boolean;
    members: User[];
    created_at: string;
    updated_at: string;
    unread_count?: number;
}

export interface Message {
    id: number;
    content: string;
    created_at: string;
    updated_at: string;
    author: User;
    is_edited: boolean;
    is_deleted?: boolean;
}

export interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (username: string, password: string) => Promise<void>;
    register: (username: string, email: string, password: string) => Promise<void>;
    logout: () => void;
}
