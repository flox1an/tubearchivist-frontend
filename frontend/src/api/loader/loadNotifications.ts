import APIClient from '../../functions/APIClient';

type NotificationType = {
  title: string;
  group: string;
  api_stop: boolean;
  level: string;
  id: string;
  command: boolean | string;
  messages: string[];
  progress: number;
};

export type NotificationResponseType = NotificationType[];

const loadNotifications = () => APIClient<NotificationResponseType>('/api/notification/');

export default loadNotifications;
