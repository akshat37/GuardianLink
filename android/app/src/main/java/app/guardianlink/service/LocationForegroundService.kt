package app.guardianlink.service

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.SharedPreferences
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import app.guardianlink.GuardianLinkApp
import app.guardianlink.MainActivity
import app.guardianlink.R
import app.guardianlink.data.repository.LocationRepository
import com.google.android.gms.location.*
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.*
import javax.inject.Inject

@AndroidEntryPoint
class LocationForegroundService : Service() {

    @Inject lateinit var locationRepository: LocationRepository

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var fusedClient: FusedLocationProviderClient
    private lateinit var locationCallback: LocationCallback
    private var autoStopJob: Job? = null

    companion object {
        const val ACTION_STOP = "STOP_LOCATION_SERVICE"
        private const val NOTIF_ID = 1001
        private const val MAX_RUNTIME_MS = 12 * 60 * 60 * 1000L // 12 hours
        private val OEM_BRANDS = setOf("xiaomi", "realme", "oneplus", "samsung")
    }

    override fun onCreate() {
        super.onCreate()
        fusedClient = LocationServices.getFusedLocationProviderClient(this)
        locationCallback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                val loc = result.lastLocation ?: return
                serviceScope.launch {
                    locationRepository.updateLocation(
                        latitude = loc.latitude,
                        longitude = loc.longitude,
                        accuracy = loc.accuracy,
                        speed = loc.speed
                    )
                }
            }
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }

        startForeground(NOTIF_ID, buildNotification())
        requestLocationUpdates()
        showBatteryOptWarningIfNeeded()

        autoStopJob = serviceScope.launch {
            delay(MAX_RUNTIME_MS)
            stopSelf()
        }

        return START_STICKY
    }

    @Suppress("MissingPermission")
    private fun requestLocationUpdates() {
        val request = LocationRequest.Builder(Priority.PRIORITY_BALANCED_POWER_ACCURACY, 120_000L)
            .setMinUpdateIntervalMillis(60_000L)
            .build()
        fusedClient.requestLocationUpdates(request, locationCallback, Looper.getMainLooper())
    }

    private fun buildNotification(): Notification {
        val intent = Intent(this, MainActivity::class.java)
        val pi = PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_IMMUTABLE)

        return NotificationCompat.Builder(this, GuardianLinkApp.LOCATION_CHANNEL_ID)
            .setContentTitle(getString(R.string.app_name))
            .setContentText(getString(R.string.notification_location_text))
            .setSmallIcon(R.drawable.ic_notification)
            .setContentIntent(pi)
            .setOngoing(true)
            .setSilent(true)
            .build()
    }

    private fun showBatteryOptWarningIfNeeded() {
        val prefs: SharedPreferences = getSharedPreferences("gl_prefs", MODE_PRIVATE)
        val shown = prefs.getBoolean("battery_opt_shown", false)
        if (shown) return

        val brand = Build.MANUFACTURER.lowercase()
        if (OEM_BRANDS.any { brand.contains(it) }) {
            val intent = Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                data = android.net.Uri.parse("package:$packageName")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            val pi = PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_IMMUTABLE)

            val notif = NotificationCompat.Builder(this, GuardianLinkApp.SOS_CHANNEL_ID)
                .setContentTitle("Improve GuardianLink reliability")
                .setContentText(getString(R.string.battery_optimization_warning))
                .setSmallIcon(R.drawable.ic_notification)
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build()

            val nm = getSystemService(NotificationManager::class.java)
            nm.notify(1002, notif)
            prefs.edit().putBoolean("battery_opt_shown", true).apply()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        fusedClient.removeLocationUpdates(locationCallback)
        autoStopJob?.cancel()
        serviceScope.cancel()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
