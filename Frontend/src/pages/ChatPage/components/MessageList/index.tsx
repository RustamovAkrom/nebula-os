import React, { useEffect, useRef } from 'react';
import type { Message, User } from '../../../../types/indexType';
import MessageBubble from '../MessageBubble';
import styles from './MessageList.module.scss';

interface MessageListProps {
    messages: Message[];
    currentUser: User | null;
    onEditMessage: (message: Message) => void;
    onDeleteMessage: (messageId: number) => void;
    typingUsers?: { [key: number]: string };
}

const MessageList: React.FC<MessageListProps> = ({
    messages,
    currentUser,
    onEditMessage,
    onDeleteMessage,
    typingUsers = {}
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    if (messages.length === 0) {
        return (
            <div className={styles.emptyState}>
                <div className={styles.emptyContent}>
                    <div className={styles.emptyIcon}>💬</div>
                    <p className={styles.emptyTitle}>No messages yet</p>
                    <p className={styles.emptySubtitle}>Be the first to send a message!</p>
                </div>
            </div>
        );
    }

    return (
        <div ref={containerRef} className={styles.messageList}>
            {messages.map((message) => (
                <MessageBubble
                    key={message.id}
                    message={message}
                    currentUser={currentUser}
                    onEdit={onEditMessage}
                    onDelete={onDeleteMessage}
                />
            ))}

            {Object.keys(typingUsers).length > 0 && (
                <div className={styles.typingIndicator}>
                    <div className={styles.typingDots}>
                        <span className={styles.dot}></span>
                        <span className={styles.dot}></span>
                        <span className={styles.dot}></span>
                    </div>
                    <span className={styles.typingText}>
                        {Object.values(typingUsers).join(', ')} typing...
                    </span>
                </div>
            )}

            <div ref={messagesEndRef} />
        </div>
    );
};

export default MessageList;
