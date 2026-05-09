import { useEffect, useRef, useState, useCallback } from 'react';
import type { Message } from '../types/indexType';

export const useWebSocket = (groupId: number | null, onNewMessage: (msg: Message) => void) => {
    const [isConnected, setIsConnected] = useState(false);
    const [typingUsers, setTypingUsers] = useState<{ [key: number]: string }>({});
    const ws = useRef<WebSocket | null>(null);
    const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
    const reconnectAttempts = useRef(0);

    const connect = useCallback(() => {
        if (!groupId) return;

        const token = localStorage.getItem('access_token');
        if (!token) return;

        const wsUrl = `ws://127.0.0.1:8000/ws/chat/${groupId}/?token=${token}`;
        ws.current = new WebSocket(wsUrl);

        ws.current.onopen = () => {
            console.log('WebSocket connected');
            setIsConnected(true);
            reconnectAttempts.current = 0;
        };

        ws.current.onmessage = (event) => {
            const data = JSON.parse(event.data);

            if (data.type === 'chat_message') {
                onNewMessage({
                    id: data.id,
                    content: data.message,
                    created_at: data.timestamp || new Date().toISOString(),
                    updated_at: data.timestamp || new Date().toISOString(),
                    author: { id: data.user_id, username: data.username, email: '' },
                    is_edited: false
                });
            } else if (data.type === 'typing_start') {
                setTypingUsers(prev => ({ ...prev, [data.user_id]: data.username }));
                setTimeout(() => {
                    setTypingUsers(prev => {
                        const newState = { ...prev };
                        delete newState[data.user_id];
                        return newState;
                    });
                }, 3000);
            } else if (data.type === 'typing_stop') {
                setTypingUsers(prev => {
                    const newState = { ...prev };
                    delete newState[data.user_id];
                    return newState;
                });
            }
        };

        ws.current.onerror = (error) => {
            console.error('WebSocket error:', error);
            setIsConnected(false);
        };

        ws.current.onclose = () => {
            console.log('WebSocket disconnected');
            setIsConnected(false);

            // Reconnect with exponential backoff
            if (reconnectAttempts.current < 5) {
                const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
                reconnectTimeout.current = setTimeout(() => {
                    reconnectAttempts.current++;
                    connect();
                }, delay);
            }
        };
    }, [groupId, onNewMessage]);

    useEffect(() => {
        connect();

        return () => {
            if (ws.current) {
                ws.current.close();
            }
            if (reconnectTimeout.current) {
                clearTimeout(reconnectTimeout.current);
            }
        };
    }, [connect]);

    const sendMessage = useCallback((type: string, data: any) => {
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type, ...data }));
        }
    }, []);

    const sendChatMessage = useCallback((content: string) => {
        sendMessage('chat_message', { message: content, timestamp: new Date().toISOString() });
    }, [sendMessage]);

    const sendTyping = useCallback(() => {
        sendMessage('typing_start', {});

        const timeout = setTimeout(() => {
            sendMessage('typing_stop', {});
        }, 2000);

        return () => clearTimeout(timeout);
    }, [sendMessage]);

    return { isConnected, typingUsers, sendChatMessage, sendTyping };
};
