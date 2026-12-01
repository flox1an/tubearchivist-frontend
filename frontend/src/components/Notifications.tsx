import { Fragment, useEffect, useState } from 'react';
import loadNotifications, {
  NotificationPages,
  NotificationResponseType,
} from '../api/loader/loadNotifications';
import { Square } from 'lucide-react';
import stopTaskByName from '../api/actions/stopTaskByName';
import { ApiResponseType } from '../functions/APIClient';

type NotificationsProps = {
  pageName: NotificationPages;
  includeReindex?: boolean;
  update?: boolean;
  setShouldRefresh?: (isDone: boolean) => void;
};

const Notifications = ({
  pageName,
  includeReindex = false,
  update,
  setShouldRefresh,
}: NotificationsProps) => {
  const [notificationResponse, setNotificationResponse] =
    useState<ApiResponseType<NotificationResponseType>>();

  const { data: notificationResponseData } = notificationResponse ?? {};

  useEffect(() => {
    const intervalId = setInterval(async () => {
      const notifications = await loadNotifications(pageName, includeReindex);
      const { data: notificationsData } = notifications ?? {};

      if (notificationsData?.length === 0) {
        setNotificationResponse(notifications);
        clearInterval(intervalId);
        setShouldRefresh?.(true);
        return;
      } else {
        setShouldRefresh?.(false);
      }

      setNotificationResponse(notifications);
    }, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [pageName, update, setShouldRefresh, includeReindex]);

  if (notificationResponseData?.length === 0) {
    return [];
  }

  return (
    <>
      {notificationResponseData?.map(notification => (
        <div id={notification.id} className="activity-notification" key={notification.id}>
          <strong>{notification.title}</strong>
          <p>
            {notification.messages.map?.(message => {
              return (
                <Fragment key={message}>
                  {message}
                  <br />
                </Fragment>
              );
            }) || notification.messages}
          </p>
          {notification['api_stop'] && notification.command !== 'STOP' && (
            <button
              className="icon-btn"
              aria-label="Stop task"
              title="Stop task"
              onClick={async () => {
                await stopTaskByName(notification.id);
              }}
            >
              <Square size={16} />
            </button>
          )}
          <div
            className="activity-progress"
            style={{ width: `${notification.progress * 100 || 0}%` }}
          ></div>
        </div>
      ))}
    </>
  );
};

export default Notifications;
