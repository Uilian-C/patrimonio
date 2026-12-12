package br.app.patrimonio;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

/** Widget "Lançar": botões que abrem o app direto no formulário (despesa ou receita) ou no Livre para gastar. */
public class LancarWidget extends AppWidgetProvider {
    private static final String BASE = "https://uilian-c.github.io/patrimonio/?novo=";

    private static PendingIntent abrir(Context ctx, String tipo, int req) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(BASE + tipo));
        i.setComponent(new ComponentName(ctx, "com.google.androidbrowserhelper.trusted.LauncherActivity"));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (android.os.Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getActivity(ctx, req, i, fl);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_lancar);
            v.setOnClickPendingIntent(R.id.w_despesa, abrir(ctx, "despesa", 1));
            v.setOnClickPendingIntent(R.id.w_receita, abrir(ctx, "receita", 2));
            v.setOnClickPendingIntent(R.id.w_livre, abrir(ctx, "livre", 3));
            mgr.updateAppWidget(id, v);
        }
    }
}
