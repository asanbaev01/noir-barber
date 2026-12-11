import type { LocalizedText, NotificationDTO } from '@noir/shared';

export type NotificationType = NotificationDTO['type'];

export interface TemplateData {
  service: LocalizedText;
  barber: string;
  /** Local date and time label, e.g. "2026-12-12 14:30". */
  when: string;
}

const L = (ky: string, ru: string, en: string): LocalizedText => ({ ky, ru, en });

/** Message texts in all three languages; email and Telegram use the recipient's language (default Kyrgyz). */
export function render(type: NotificationType, d: TemplateData): { title: LocalizedText; body: LocalizedText } {
  const s = d.service;
  switch (type) {
    case 'booking_created':
      return {
        title: L('Жазылуу кабыл алынды', 'Запись принята', 'Booking received'),
        body: L(
          `${s.ky} · ${d.barber} · ${d.when}. Барбер ырастаганда билдиребиз.`,
          `${s.ru} · ${d.barber} · ${d.when}. Сообщим, когда барбер подтвердит.`,
          `${s.en} · ${d.barber} · ${d.when}. We will let you know when it is confirmed.`,
        ),
      };
    case 'booking_confirmed':
      return {
        title: L('Жазылуу ырасталды', 'Запись подтверждена', 'Booking confirmed'),
        body: L(
          `${s.ky} · ${d.barber} · ${d.when}. Күтөбүз!`,
          `${s.ru} · ${d.barber} · ${d.when}. Ждём вас!`,
          `${s.en} · ${d.barber} · ${d.when}. See you soon!`,
        ),
      };
    case 'booking_cancelled':
      return {
        title: L('Жазылуу жокко чыгарылды', 'Запись отменена', 'Booking cancelled'),
        body: L(`${s.ky} · ${d.barber} · ${d.when}`, `${s.ru} · ${d.barber} · ${d.when}`, `${s.en} · ${d.barber} · ${d.when}`),
      };
    case 'booking_completed':
      return {
        title: L('Келгениңиз үчүн рахмат', 'Спасибо за визит', 'Thank you for visiting'),
        body: L(
          `${s.ky} · ${d.barber}. Пикир калтырыңыз — бул бизге жардам берет.`,
          `${s.ru} · ${d.barber}. Оставьте отзыв — это помогает нам.`,
          `${s.en} · ${d.barber}. Leave a review — it helps us a lot.`,
        ),
      };
    case 'reminder':
      return {
        title: L('Эскертме: жазылууңуз жакында', 'Напоминание о записи', 'Booking reminder'),
        body: L(`${s.ky} · ${d.barber} · ${d.when}`, `${s.ru} · ${d.barber} · ${d.when}`, `${s.en} · ${d.barber} · ${d.when}`),
      };
    case 'review_published':
      return {
        title: L('Пикириңиз жарыяланды', 'Ваш отзыв опубликован', 'Your review is published'),
        body: L(`${d.barber} · рахмат!`, `${d.barber} · спасибо!`, `${d.barber} · thank you!`),
      };
  }
}
