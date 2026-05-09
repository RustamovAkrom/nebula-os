import React from 'react';
import type { User, ChatGroup } from '../../../../types/indexType';
import { LogOut, Hash, Users, Plus, MessageCircle } from 'lucide-react';
import styles from './Sidebar.module.scss';

interface SidebarProps {
    groups: ChatGroup[];
    selectedGroup: ChatGroup | null;
    currentUser: User | null;
    onSelectGroup: (group: ChatGroup) => void;
    onCreateGroup: () => void;
    onCreatePrivate: () => void;
    onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
    groups,
    selectedGroup,
    currentUser,
    onSelectGroup,
    onCreateGroup,
    onCreatePrivate,
    onLogout
}) => {
    return (
        <aside className={styles.sidebar}>
            <div className={styles.header}>
                <div className={styles.logo}>
                    <MessageCircle size={24} color="#22d3ee" />
                    <h1>NEBULA.OS</h1>
                </div>
                <div className={styles.actions}>
                    <button onClick={onCreatePrivate} title="Private chat">
                        <Users size={18} />
                    </button>
                    <button onClick={onCreateGroup} title="Group chat">
                        <Plus size={18} />
                    </button>
                </div>
            </div>

            <nav className={styles.nav}>
                <p className={styles.navTitle}>Conversations</p>
                <div className={styles.groupsList}>
                    {groups.map((group) => (
                        <button
                            key={group.id}
                            onClick={() => onSelectGroup(group)}
                            className={`${styles.groupButton} ${selectedGroup?.id === group.id ? styles.active : ''}`}
                        >
                            <div className={`${styles.iconWrapper} ${group.is_private ? styles.private : styles.public}`}>
                                {group.is_private ? <Users size={14} /> : <Hash size={14} />}
                            </div>
                            <span className={styles.groupName}>{group.name}</span>
                            {group.unread_count && group.unread_count > 0 && (
                                <span className={styles.unreadBadge}>{group.unread_count}</span>
                            )}
                        </button>
                    ))}
                </div>
            </nav>

            <div className={styles.profile}>
                <div className={styles.profileCard}>
                    <div className={styles.userInfo}>
                        <div className={styles.avatar}>
                            {currentUser?.username?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className={styles.userDetails}>
                            <div className={styles.username}>{currentUser?.username}</div>
                            <div className={styles.status}>
                                <span className={styles.statusDot}></span>
                                <span>Online</span>
                            </div>
                        </div>
                    </div>
                    <button onClick={onLogout} className={styles.logoutBtn}>
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
