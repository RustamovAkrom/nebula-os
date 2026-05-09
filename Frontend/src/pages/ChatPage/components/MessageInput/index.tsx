import React, { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import styles from './MessageInput.module.scss';

interface MessageInputProps {
    onSend: (content: string) => void;
    onTyping?: () => void;
    placeholder?: string;
    editingMessage?: { id: number; content: string } | null;
    onCancelEdit?: () => void;
}

const MessageInput: React.FC<MessageInputProps> = ({
    onSend,
    onTyping,
    placeholder = "Type a message...",
    editingMessage,
    onCancelEdit
}) => {
    const [input, setInput] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (editingMessage) {
            setInput(editingMessage.content);
            inputRef.current?.focus();
        }
    }, [editingMessage]);

    const handleSend = () => {
        if (!input.trim()) return;
        onSend(input.trim());
        setInput('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInput(e.target.value);
        onTyping?.();
    };

    return (
        <div className={styles.inputContainer}>
            {editingMessage && (
                <div className={styles.editBar}>
                    <div className={styles.editInfo}>
                        <span>✏️</span>
                        <span>Editing message</span>
                    </div>
                    <button onClick={onCancelEdit} className={styles.cancelButton}>
                        Cancel
                    </button>
                </div>
            )}

            <div className={styles.inputWrapper}>
                <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    placeholder={editingMessage ? "Edit message..." : placeholder}
                    className={styles.input}
                />
                <button
                    onClick={handleSend}
                    disabled={!input.trim()}
                    className={styles.sendButton}
                >
                    <Send size={18} />
                </button>
            </div>
        </div>
    );
};

export default MessageInput;
