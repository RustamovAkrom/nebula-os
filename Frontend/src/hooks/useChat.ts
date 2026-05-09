import { useState, useEffect, useRef } from 'react';
import type { Message } from '../types/indexType';

export const useChat = (roomName: string | undefined) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const socketRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        if (!roomName) return;

        const url = `ws://127.0.0.1:8000/ws/chat/${roomName}/`;
        socketRef.current = new WebSocket(url);

        socketRef.current.onmessage = (event) => {
            const data: Message = JSON.parse(event.data);
            setMessages((prev) => [...prev, data]);
        };

        return () => {
            socketRef.current?.close();
        };
    }, [roomName]);

    const sendMessage = (content: string, username: string, groupId: number) => {
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify({
                message: content,
                username: username,
                group_id: groupId
            }));
        }
    };

    return { messages, setMessages, sendMessage };
};
