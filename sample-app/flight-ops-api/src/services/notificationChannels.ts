import type { NotificationChannel, Passenger } from '../domain/types.js';
import type { Logger } from '../utils/logger.js';

export interface OutboundMessage {
  passenger: Passenger;
  message: string;
}

export type ChannelSender = (msg: OutboundMessage) => Promise<void>;
export type ChannelSenders = Record<NotificationChannel, ChannelSender>;

/** Stub gateways for SMS/email/push. They only log metadata, never message content or contact details. */
export function createChannelSenders(logger: Logger): ChannelSenders {
  const stub =
    (channel: NotificationChannel): ChannelSender =>
    async ({ passenger }) => {
      await new Promise((r) => setTimeout(r, 5));
      logger.info('notification.delivered', { channel, passengerId: passenger.id });
    };
  return { sms: stub('sms'), email: stub('email'), push: stub('push') };
}
