import React from 'react';
import type { ChatGroup, Message, User } from '../../../../types/indexType';
import MessageList from '../MessageList';
import MessageInput from '../MessageInput';
import { Hash, Users } from 'lucide-react';
import styles from './ChatArea.module.scss';

interface ChatAreaProps {
    selectedGroup: ChatGroup;
    messages: Message[];
    currentUser: User | null;
    typingUsers: { [key: number]: string };
    editingMessage: Message | null;
    onSendMessage: (content: string) => void;
    onEditMessage: (content: string) => void;
    onDeleteMessage: (messageId: number) => void;
    onSetEditingMessage: (message: Message | null) => void;
    onTyping: () => void;
}

const ChatArea: React.FC<ChatAreaProps> = ({
    selectedGroup,
    messages,
    currentUser,
    typingUsers,
    editingMessage,
    onSendMessage,
    onEditMessage,
    onDeleteMessage,
    onSetEditingMessage,
    onTyping
}) => {
    const handleSend = (content: string) => {
        if (editingMessage) {
            onEditMessage(content);
        } else {
            onSendMessage(content);
        }
    };

    return (
        <div className={styles.chatArea}>
            <header className={styles.header}>
                <div className={styles.groupInfo}>
                    <div className={styles.iconWrapper}>
                        {selectedGroup.is_private ? <Users size={16} /> : <Hash size={16} />}
                    </div>
                    <h2 className={styles.groupName}>{selectedGroup.name}</h2>
                    {Object.keys(typingUsers).length > 0 && (
                        <div className={styles.typingIndicator}>
                            {Object.values(typingUsers).join(', ')} typing...
                        </div>
                    )}
                </div>
                <div className={styles.memberCount}>
                    {selectedGroup.members?.length || 0} members
                </div>
            </header>

            {editingMessage && (
                <div className={styles.editBar}>
                    <div className={styles.editInfo}>
                        <span>✏️</span>
                        <span>Editing message</span>
                    </div>
                    <button onClick={() => onSetEditingMessage(null)} className={styles.cancelBtn}>
                        Cancel
                    </button>
                </div>
            )}

            <MessageList
                messages={messages}
                currentUser={currentUser}
                onEditMessage={onSetEditingMessage}
                onDeleteMessage={onDeleteMessage}
                typingUsers={typingUsers}
            />

            <MessageInput
                onSend={handleSend}
                onTyping={onTyping}
                placeholder={`Message #${selectedGroup.name}...`}
                editingMessage={editingMessage}
                onCancelEdit={() => onSetEditingMessage(null)}
            />
        </div>
    );
};

export default ChatArea;
