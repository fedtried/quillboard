import { nanoid } from 'nanoid';
export const newId = () => nanoid(12);
export const now = () => Date.now();
export const today = () => new Date().toISOString().slice(0, 10);
