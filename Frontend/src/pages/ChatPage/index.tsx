import React, { useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';
import type { ChatGroup, Message, User } from '../../types/indexType';
import { useWebSocket } from '../../hooks/useWebSocket';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import CreateChatModal from '../../components/Modal';
import styles from './ChatPage.module.scss';

const ChatPage: React.FC = () => {
    const auth = useContext(AuthContext);
    const [groups, setGroups] = useState<ChatGroup[]>([]);
    const [selectedGroup, setSelectedGroup] = useState<ChatGroup | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingMessage, setEditingMessage] = useState<Message | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showUserSearch, setShowUserSearch] = useState(false);
    const [availableUsers, setAvailableUsers] = useState<User[]>([]);

    // Refs для оптимизации
    const isMounted = useRef(true);
    const groupsInterval = useRef<number | null>(null);

    // Мемоизация текущего пользователя
    const currentUser = useMemo(() => auth?.user || null, [auth?.user]);

    // WebSocket с оптимизированным обновлением сообщений
    const { typingUsers, sendChatMessage, sendTyping } = useWebSocket(
        selectedGroup?.id || null,
        useCallback((newMsg: Message) => {
            setMessages(prev => {
                // Проверяем, нет ли уже такого сообщения (избегаем дубликатов)
                if (prev.some(m => m.id === newMsg.id)) return prev;
                return [...prev, newMsg];
            });
        }, [])
    );

    // Загрузка групп с отменой при размонтировании
    const loadGroups = useCallback(async () => {
        try {
            const res = await api.get('chats/');
            if (!isMounted.current) return;

            const groupsList = Array.isArray(res.data) ? res.data : res.data.results || [];
            setGroups(groupsList);

            if (groupsList.length > 0 && !selectedGroup) {
                setSelectedGroup(groupsList[0]);
            }
        } catch (err) {
            console.error('Error loading groups:', err);
        } finally {
            if (isMounted.current) setLoading(false);
        }
    }, [selectedGroup]);

    // Загрузка сообщений с кэшированием
    const loadMessages = useCallback(async () => {
        if (!selectedGroup) return;

        try {
            const res = await api.get(`chats/${selectedGroup.id}/messages/`);
            if (!isMounted.current) return;

            const messagesList = Array.isArray(res.data) ? res.data : res.data.results || [];
            setMessages(messagesList);
        } catch (err) {
            console.error('Error loading messages:', err);
        }
    }, [selectedGroup]);

    // Загрузка пользователей с debounce
    const loadUsers = useCallback(async () => {
        try {
            const res = await api.get('users/');
            if (!isMounted.current) return;

            const users = Array.isArray(res.data) ? res.data : res.data.results || [];
            setAvailableUsers(users.filter((u: User) => u.id !== currentUser?.id));
        } catch (err) {
            console.error('Error loading users:', err);
        }
    }, [currentUser?.id]);

    // Эффекты с очисткой
    useEffect(() => {
        isMounted.current = true;

        loadGroups();
        groupsInterval.current = setInterval(loadGroups, 30000);

        return () => {
            isMounted.current = false;
            if (groupsInterval.current) clearInterval(groupsInterval.current);
        };
    }, [loadGroups]);

    useEffect(() => {
        loadMessages();
    }, [loadMessages]);

    // Оптимизированные обработчики
    const handleCreateGroup = useCallback(async (name: string, isPrivate: boolean, userId?: number | number[]) => {
        try {
            const res = await api.post('chats/', { name, is_private: isPrivate });

            if (Array.isArray(userId) && userId.length > 0) {
                await Promise.all(
                    userId.map(id => api.post(`chats/${res.data.id}/add_member/`, { user_id: id }))
                );
            }

            if (typeof userId === 'number') {
                await api.post(`chats/${res.data.id}/add_member/`, { user_id: userId });
            }

            await loadGroups();
            setShowCreateModal(false);
        } catch (err) {
            console.error('Error creating group:', err);
        }
    }, [loadGroups]);

    const handleCreatePrivate = useCallback(async (userId: number) => {
        try {
            const res = await api.post('chats/get_or_create_dm/', { user_id: userId });
            await loadGroups();
            setSelectedGroup(res.data);
            setShowUserSearch(false);
        } catch (err) {
            console.error('Error creating private chat:', err);
        }
    }, [loadGroups]);

    const handleDeleteMessage = useCallback(async (messageId: number) => {
        try {
            await api.delete(`chats/${selectedGroup?.id}/messages/${messageId}/`);
            setMessages(prev => prev.filter(m => m.id !== messageId));
        } catch (err) {
            console.error('Error deleting message:', err);
        }
    }, [selectedGroup?.id]);

    const handleEditMessage = useCallback(async (content: string) => {
        if (!editingMessage) return;

        try {
            const res = await api.patch(
                `chats/${selectedGroup?.id}/messages/${editingMessage.id}/`,
                { content }
            );
            setMessages(prev => prev.map(m => m.id === editingMessage.id ? res.data : m));
            setEditingMessage(null);
        } catch (err) {
            console.error('Error editing message:', err);
        }
    }, [editingMessage, selectedGroup?.id]);

    // Мемоизация пропсов для дочерних компонентов
    const sidebarProps = useMemo(() => ({
        groups,
        selectedGroup,
        currentUser,
        onSelectGroup: setSelectedGroup,
        onCreateGroup: () => {
            loadUsers();
            setShowCreateModal(true);
        },
        onCreatePrivate: () => {
            loadUsers();
            setShowUserSearch(true);
        },
        onLogout: auth?.logout || (() => {})
    }), [groups, selectedGroup, currentUser, auth?.logout, loadUsers]);

    const chatAreaProps = useMemo(() => ({
        selectedGroup: selectedGroup!,
        messages,
        currentUser,
        typingUsers,
        editingMessage,
        onSendMessage: sendChatMessage,
        onEditMessage: handleEditMessage,
        onDeleteMessage: handleDeleteMessage,
        onSetEditingMessage: setEditingMessage,
        onTyping: sendTyping
    }), [selectedGroup, messages, currentUser, typingUsers, editingMessage,
        sendChatMessage, handleEditMessage, handleDeleteMessage, sendTyping]);

    if (loading) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner}></div>
                <span>Loading...</span>
            </div>
        );
    }

    return (
        <div className={styles.chatPage}>
            <Sidebar {...sidebarProps} />

            <div className={styles.mainContainer}>
                {selectedGroup ? (
                    <ChatArea {...chatAreaProps} />
                ) : (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>💬</div>
                        <p className={styles.emptyTitle}>Select a chat to start messaging</p>
                        <p className={styles.emptySubtitle}>or create a new conversation</p>
                    </div>
                )}
            </div>

            <CreateChatModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onCreate={handleCreateGroup}
                users={availableUsers}
            />

            <CreateChatModal
                isOpen={showUserSearch}
                onClose={() => setShowUserSearch(false)}
                onCreate={async (_, __, userId) => {
                    if (typeof userId === 'number') {
                        await handleCreatePrivate(userId);
                    }
                }}
                users={availableUsers}
                isPrivateMode
            />
        </div>
    );
};

export default ChatPage;
