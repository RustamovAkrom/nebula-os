import React, { useState } from 'react';
import type { User } from '../../types/indexType';
import { X, Users, Search } from 'lucide-react';
import styles from './Modal.module.scss';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (name: string, isPrivate: boolean, userId?: number | number[]) => Promise<void>;
    users: User[];
    isPrivateMode?: boolean;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, onCreate, users, isPrivateMode = false }) => {
    const [chatName, setChatName] = useState('');
    const [isPrivate, setIsPrivate] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
    const [selectedUser, setSelectedUser] = useState<number | null>(null);
    const [search, setSearch] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (isPrivateMode) {
            if (selectedUser) {
                await onCreate('', true, selectedUser);
            }
        } else {
            if (!chatName.trim()) return;
            await onCreate(chatName, isPrivate, selectedUsers);
        }

        resetForm();
        onClose();
    };

    const resetForm = () => {
        setChatName('');
        setIsPrivate(false);
        setSelectedUsers([]);
        setSelectedUser(null);
        setSearch('');
    };

    const toggleUser = (userId: number) => {
        setSelectedUsers(prev =>
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };

    const filteredUsers = users.filter(u =>
        u.username.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.header}>
                    <div className={styles.title}>
                        <div className={styles.iconWrapper}>
                            <Users size={20} />
                        </div>
                        <span>{isPrivateMode ? 'Start Private Chat' : 'Create Group Chat'}</span>
                    </div>
                    <button onClick={onClose} className={styles.closeBtn}>
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    {!isPrivateMode && (
                        <>
                            <input
                                type="text"
                                placeholder="Chat name"
                                value={chatName}
                                onChange={(e) => setChatName(e.target.value)}
                                className={styles.input}
                                autoFocus
                            />

                            <label className={styles.checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={isPrivate}
                                    onChange={(e) => setIsPrivate(e.target.checked)}
                                />
                                <span>Private group (invite only)</span>
                            </label>
                        </>
                    )}

                    {!isPrivateMode && !isPrivate && (
                        <>
                            <p className={styles.sectionTitle}>Add members (optional)</p>
                            <div className={styles.searchWrapper}>
                                <Search size={16} className={styles.searchIcon} />
                                <input
                                    type="text"
                                    placeholder="Search users..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className={styles.searchInput}
                                />
                            </div>
                            <div className={styles.usersList}>
                                {filteredUsers.map(user => (
                                    <label key={user.id} className={styles.userItem}>
                                        <input
                                            type="checkbox"
                                            checked={selectedUsers.includes(user.id)}
                                            onChange={() => toggleUser(user.id)}
                                        />
                                        <div className={styles.userInfo}>
                                            <div className={styles.userName}>{user.username}</div>
                                            <div className={styles.userEmail}>{user.email}</div>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </>
                    )}

                    {isPrivateMode && (
                        <>
                            <div className={styles.searchWrapper}>
                                <Search size={16} className={styles.searchIcon} />
                                <input
                                    type="text"
                                    placeholder="Search users..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className={styles.searchInput}
                                />
                            </div>
                            <div className={styles.usersList}>
                                {filteredUsers.map(user => (
                                    <button
                                        key={user.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedUser(user.id);
                                            handleSubmit(new Event('submit') as any);
                                        }}
                                        className={styles.userItem}
                                    >
                                        <div className={styles.userInfo}>
                                            <div className={styles.userName}>{user.username}</div>
                                            <div className={styles.userEmail}>{user.email}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}

                    {!isPrivateMode && (
                        <button
                            type="submit"
                            disabled={!chatName.trim()}
                            className={styles.submitBtn}
                        >
                            Create Chat
                        </button>
                    )}
                </form>
            </div>
        </div>
    );
};

export default Modal;
