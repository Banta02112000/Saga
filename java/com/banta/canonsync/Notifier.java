package com.banta.canonsync;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

final class Notifier {
    static final String CHANNEL = "releases";

    private Notifier() {
    }

    static final String STATUS = "status";
    static final int STATUS_ID = 42;

    // Quiet, updatable "Syncing… / Sync finished" notification. pct < 0 = no progress bar.
    static void status(Context ctx, String title, String text, int pct, boolean ongoing) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService("notification");
            NotificationChannel ch = new NotificationChannel(STATUS, "Sync status", 2); // IMPORTANCE_LOW: no sound
            ch.setDescription("Progress and result of syncs and scans");
            nm.createNotificationChannel(ch);
            Intent open = new Intent(ctx, MainActivity.class);
            open.putExtra("tab", "home");
            open.addFlags(0x10000000 | 0x20000000 | 0x00020000);
            PendingIntent pi = PendingIntent.getActivity(ctx, STATUS_ID, open, 0x04000000 | 0x08000000);
            int icon = ctx.getResources().getIdentifier("ic_stat_canon", "drawable", ctx.getPackageName());
            if (icon == 0) icon = ctx.getResources().getIdentifier("stat_notify_sync", "drawable", "android");
            Notification.Builder b = new Notification.Builder(ctx, STATUS)
                    .setSmallIcon(icon)
                    .setContentTitle(title)
                    .setContentText(text)
                    .setStyle(new Notification.BigTextStyle().bigText(text))
                    .setColor(0xFFF5B841)
                    .setOnlyAlertOnce(true)
                    .setOngoing(ongoing)
                    .setAutoCancel(!ongoing)
                    .setContentIntent(pi);
            if (pct >= 0) b.setProgress(100, pct, false);
            nm.notify(STATUS_ID, b.build());
        } catch (Throwable ignored) {
        }
    }

    // 0.9.2: while a play or reading timer runs, a quiet notification that stays, with the time counting up and a Stop
    // button. The button's tap goes to pending_actions.json like Mark watched ({op: "timer_stop", kind, ms}).
    static final String TIMERS = "timers";

    static int timerId(String kind) {
        return "book".equals(kind) ? 44 : 43;
    }

    static void timer(Context ctx, String kind, String title, String text, long start, String label) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService("notification");
            NotificationChannel ch = new NotificationChannel(TIMERS, "Timers", 2); // IMPORTANCE_LOW: no sound
            ch.setDescription("A play or reading timer that's running");
            nm.createNotificationChannel(ch);
            int id = timerId(kind);
            Intent open = new Intent(ctx, MainActivity.class);
            open.putExtra("tab", "book".equals(kind) ? "books" : "games");
            open.addFlags(0x10000000 | 0x20000000 | 0x00020000);
            PendingIntent pi = PendingIntent.getActivity(ctx, id, open, 0x04000000 | 0x08000000);
            int icon = ctx.getResources().getIdentifier("ic_stat_canon", "drawable", ctx.getPackageName());
            if (icon == 0) icon = ctx.getResources().getIdentifier("ic_menu_recent_history", "drawable", "android");
            String payload = "{\"op\":\"timer_stop\",\"kind\":\"" + ("book".equals(kind) ? "book" : "game") + "\",\"ms\":__NOWMS__}";
            PendingIntent ap;
            if ("book".equals(kind)) {
                // a reading timer's Stop opens Saga (it asks which page you reached); Android 12 and later don't let a
                // button's receiver open the app, so the button opens it itself and MainActivity notes the stop
                Intent o = new Intent(ctx, MainActivity.class);
                o.putExtra("tab", "books");
                o.putExtra("pending", payload);
                o.putExtra("nid", id);
                o.addFlags(0x10000000 | 0x20000000 | 0x00020000);
                ap = PendingIntent.getActivity(ctx, id + 100, o, 0x04000000 | 0x08000000);
            } else {
                Intent act = new Intent().setClassName(ctx, "com.banta.canonsync.ActionReceiver");
                act.putExtra("payload", payload);
                act.putExtra("id", id);
                ap = PendingIntent.getBroadcast(ctx, id, act, 0x04000000 | 0x08000000);
            }
            Notification.Builder b = new Notification.Builder(ctx, TIMERS)
                    .setSmallIcon(icon)
                    .setContentTitle(title)
                    .setContentText(text)
                    .setColor(0xFFF5B841)
                    .setOnlyAlertOnce(true)
                    .setOngoing(true)
                    .setAutoCancel(false)
                    .setShowWhen(true)
                    .setWhen(start)
                    .setUsesChronometer(true)
                    // 0.9.3: a group of its own, so other Saga notifications bundled by Android never hide its Stop
                    .setGroup("saga_timer_" + kind)
                    .setContentIntent(pi)
                    .addAction(icon, label, ap);
            nm.notify(id, b.build());
        } catch (Throwable ignored) {
        }
    }

    static void timerCancel(Context ctx, String kind) {
        try {
            ((NotificationManager) ctx.getSystemService("notification")).cancel(timerId(kind));
        } catch (Throwable ignored) {
        }
    }

    static void cancelStatus(Context ctx) {
        try {
            ((NotificationManager) ctx.getSystemService("notification")).cancel(STATUS_ID);
        } catch (Throwable ignored) {
        }
    }

    static void post(Context ctx, int id, String title, String text, String tab) {
        post(ctx, id, title, text, tab, null, null);
    }

    static void post(Context ctx, int id, String title, String text, String tab, String label, String payload) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService("notification");
            NotificationChannel ch = new NotificationChannel(CHANNEL, "New releases", 3); // IMPORTANCE_DEFAULT
            ch.setDescription("New canon, new seasons and release days");
            nm.createNotificationChannel(ch);

            // "games" and "dw" open that tab's own screen; anything else is a tab inside Canon
            Intent open = new Intent(ctx, MainActivity.class);
            open.putExtra("tab", tab == null ? "home" : "dw".equals(tab) ? "timeline" : tab);
            open.addFlags(0x10000000 | 0x20000000 | 0x00020000); // NEW_TASK | SINGLE_TOP | REORDER_TO_FRONT
            PendingIntent pi = PendingIntent.getActivity(ctx, id, open, 0x04000000 | 0x08000000); // IMMUTABLE | UPDATE_CURRENT

            int icon = ctx.getResources().getIdentifier("ic_stat_canon", "drawable", ctx.getPackageName());
            if (icon == 0) icon = ctx.getResources().getIdentifier("stat_notify_more", "drawable", "android");

            Notification.Builder b = new Notification.Builder(ctx, CHANNEL)
                    .setSmallIcon(icon)
                    .setContentTitle(title)
                    .setContentText(text)
                    .setStyle(new Notification.BigTextStyle().bigText(text))
                    .setColor(0xFFF5B841)
                    .setAutoCancel(true)
                    .setContentIntent(pi);
            if (label != null && payload != null) {
                Intent act = new Intent().setClassName(ctx, "com.banta.canonsync.ActionReceiver");
                act.putExtra("payload", payload);
                act.putExtra("id", id);
                PendingIntent ap = PendingIntent.getBroadcast(ctx, id, act, 0x04000000 | 0x08000000);
                b.addAction(icon, label, ap);
            }
            nm.notify(id, b.build());
        } catch (Throwable ignored) {
        }
    }
}
