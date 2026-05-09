import React, { useState } from 'react';
import type { Message, User } from '../../../../types/indexType';
import { Edit2, Trash2, Copy, CheckCheck } from 'lucide-react';
import styles from './MessageBubble.module.scss';

interface MessageBubbleProps {
    message: Message;
    currentUser: User | null;
    onEdit?: (message: Message) => void;
    onDelete?: (messageId: number) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, currentUser, onEdit, onDelete }) => {
    const [copied, setCopied] = useState(false);
    const isOwn = message.author.id === currentUser?.id;

    const handleCopy = async () => {
        await navigator.clipboard.writeText(message.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const formatTime = (date: string) => {
        const msgDate = new Date(date);
        const now = new Date();
        const diff = now.getTime() - msgDate.getTime();
        const hours = diff / (1000 * 60 * 60);

        if (hours < 24) {
            return msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else if (hours < 48) {
            return 'Yesterday';
        }
        return msgDate.toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    if (message.is_deleted) {
        return (
            <div className={styles.deletedMessage}>
                Message deleted
            </div>
        );
    }

    return (
        <div className={`${styles.messageWrapper} ${isOwn ? styles.own : styles.other}`}>
            <div className={styles.messageContainer}>
                {!isOwn && (
                    <div className={styles.messageHeader}>
                        {message.author.username}
                    </div>
                )}

                <div className={`${styles.messageBubble} ${isOwn ? styles.own : styles.other}`}>
                    <p className={styles.messageContent}>{message.content}</p>
                    <div className={styles.messageFooter}>
                        <span className={styles.timestamp}>{formatTime(message.created_at)}</span>
                        {message.is_edited && <span className={styles.edited}>(edited)</span>}
                        {isOwn && <CheckCheck size={12} className={styles.delivered} />}
                    </div>
                </div>

                <div className={`${styles.actionsMenu} ${isOwn ? styles.own : styles.other}`}>
                    <div className={styles.menuButtons}>
                        <button onClick={handleCopy} title="Copy">
                            {copied ? <span className={styles.copiedIndicator}>✓</span> : <Copy size={14} />}
                        </button>
                        {isOwn && (
                            <>
                                <button onClick={() => onEdit?.(message)} title="Edit">
                                    <Edit2 size={14} />
                                </button>
                                <button onClick={() => onDelete?.(message.id)} title="Delete" className={styles.danger}>
                                    <Trash2 size={14} />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MessageBubble;
