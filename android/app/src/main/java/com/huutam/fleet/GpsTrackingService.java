package com.huutam.fleet;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;

import java.net.HttpURLConnection;
import java.net.URL;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public final class GpsTrackingService extends Service implements LocationListener {
    public static final String ACTION_START = "com.huutam.fleet.action.START_GPS";
    public static final String ACTION_STOP = "com.huutam.fleet.action.STOP_GPS";

    public static final String PREFS_NAME = "huutam_gps";
    public static final String PREF_SERVER_URL = "server_url";
    public static final String PREF_DEVICE_ID = "device_id";
    public static final String PREF_INGEST_TOKEN = "ingest_token";

    private static final String CHANNEL_ID = "huutam_gps_tracking";
    private static final int NOTIFICATION_ID = 4102;
    private static final long UPDATE_INTERVAL_MS = 15_000L;
    private static final float UPDATE_DISTANCE_M = 30f;

    private LocationManager locationManager;

    @Override
    public void onCreate() {
        super.onCreate();
        locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopTracking();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }

        startForeground(NOTIFICATION_ID, buildNotification());
        startTracking();
        return START_REDELIVER_INTENT;
    }

    private void startTracking() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        if (prefs.getString(PREF_SERVER_URL, "").isEmpty()
                || prefs.getString(PREF_DEVICE_ID, "").isEmpty()) {
            stopForeground(true);
            stopSelf();
            return;
        }
        if (locationManager == null) return;

        try {
            locationManager.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER,
                    UPDATE_INTERVAL_MS,
                    UPDATE_DISTANCE_M,
                    this,
                    Looper.getMainLooper()
            );
        } catch (SecurityException | IllegalArgumentException ignored) {
        }

        try {
            locationManager.requestLocationUpdates(
                    LocationManager.NETWORK_PROVIDER,
                    UPDATE_INTERVAL_MS,
                    UPDATE_DISTANCE_M,
                    this,
                    Looper.getMainLooper()
            );
        } catch (SecurityException | IllegalArgumentException ignored) {
        }
    }

    private void stopTracking() {
        if (locationManager != null) {
            locationManager.removeUpdates(this);
        }
    }

    @Override
    public void onLocationChanged(Location location) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String serverUrl = prefs.getString(PREF_SERVER_URL, "").trim();
        String deviceId = prefs.getString(PREF_DEVICE_ID, "").trim();
        String ingestToken = prefs.getString(PREF_INGEST_TOKEN, "").trim();
        if (serverUrl.isEmpty() || deviceId.isEmpty() || ingestToken.isEmpty()) return;

        new Thread(() -> sendPosition(serverUrl, deviceId, ingestToken, location)).start();
    }

    private void sendPosition(String serverUrl, String deviceId, String ingestToken, Location location) {
        try {
            String baseUrl = serverUrl.endsWith("/") ? serverUrl : serverUrl + "/";
            HttpURLConnection connection =
                    (HttpURLConnection) new URL(baseUrl + "api/gps/positions").openConnection();
            connection.setConnectTimeout(10_000);
            connection.setReadTimeout(10_000);
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Authorization", "Bearer " + ingestToken);
            connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            connection.setDoOutput(true);
            String json = "{"
                    + "\"device_id\":\"" + escapeJson(deviceId) + "\","
                    + "\"latitude\":" + location.getLatitude() + ","
                    + "\"longitude\":" + location.getLongitude() + ","
                    + "\"speed\":" + (location.hasSpeed() ? location.getSpeed() * 3.6f : 0) + ","
                    + "\"bearing\":" + (location.hasBearing() ? location.getBearing() : 0) + ","
                    + "\"accuracy\":" + (location.hasAccuracy() ? location.getAccuracy() : 0) + ","
                    + "\"battery\":" + readBatteryPercent()
                    + "}";
            try (OutputStream output = connection.getOutputStream()) {
                output.write(json.getBytes(StandardCharsets.UTF_8));
            }
            connection.getInputStream().close();
            connection.disconnect();
        } catch (Exception ignored) {
        }
    }

    private int readBatteryPercent() {
        BatteryManager batteryManager =
                (BatteryManager) getSystemService(Context.BATTERY_SERVICE);
        if (batteryManager == null) return -1;
        int percent = batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        return percent >= 0 ? percent : -1;
    }

    private static String escapeJson(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager =
                (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Định vị Hữu Tâm",
                NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("Gửi vị trí nền cho hệ thống quản lý đội xe");
        manager.createNotificationChannel(channel);
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                this,
                0,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder = new Notification.Builder(this, CHANNEL_ID);
        } else {
            builder = new Notification.Builder(this);
        }
        return builder
                .setContentTitle("Hữu Tâm đang gửi định vị")
                .setContentText("Vị trí nền đang được gửi tới máy chủ nội bộ")
                .setSmallIcon(android.R.drawable.ic_menu_mylocation)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .build();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        stopTracking();
        super.onDestroy();
    }
}
