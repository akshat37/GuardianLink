package app.guardianlink.domain.usecase

import android.content.Context
import android.os.*
import app.guardianlink.data.local.db.entities.SosEventEntity
import app.guardianlink.data.local.prefs.UserPreferences
import app.guardianlink.data.repository.SosRepository
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.first
import javax.inject.Inject

class TriggerSosUseCase @Inject constructor(
    private val sendSmsUseCase: SendSmsUseCase,
    private val getLocationUseCase: GetLocationUseCase,
    private val sosRepository: SosRepository,
    private val userPreferences: UserPreferences,
    @ApplicationContext private val context: Context
) {
    sealed class Result {
        data class Success(
            val smsSentCount: Int,
            val backendSynced: Boolean,
            val latitude: Double,
            val longitude: Double
        ) : Result()
        data class Error(val message: String) : Result()
    }

    suspend fun execute(incidentType: String = "SOS"): Result {
        return try {
            val riderName = userPreferences.name.first() ?: "Unknown Rider"

            // STEP 1: Get location (timeout 5 sec, fallback to last known)
            val location = getLocationUseCase.getCurrentLocation()

            // STEP 2: Send SMS immediately — primary SLA, works without internet
            val smsResult = sendSmsUseCase.execute(
                latitude = location.latitude,
                longitude = location.longitude,
                riderName = riderName,
                incidentType = incidentType
            )

            // STEP 3: Vibrate device for rider confirmation feedback
            vibrateDevice()

            // STEP 4: Log event to Room DB (works offline)
            val entity = SosEventEntity(
                latitude = location.latitude,
                longitude = location.longitude,
                incidentType = incidentType,
                smsSent = smsResult.totalSent > 0,
                smsSentTo = smsResult.results.filter { it.success }.joinToString(",") { it.phone }
            )
            sosRepository.saveLocal(entity)

            // STEP 5: Try to sync with backend (best effort, non-blocking)
            val backendSynced = try {
                sosRepository.syncToBackend(
                    latitude = location.latitude,
                    longitude = location.longitude,
                    incidentType = incidentType
                )
                true
            } catch (e: Exception) {
                sosRepository.scheduleSyncRetry(entity.id)
                false
            }

            Result.Success(
                smsSentCount = smsResult.totalSent,
                backendSynced = backendSynced,
                latitude = location.latitude,
                longitude = location.longitude
            )
        } catch (e: Exception) {
            Result.Error(e.message ?: "Unknown error during SOS")
        }
    }

    private fun vibrateDevice() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager = context.getSystemService(VibratorManager::class.java)
            manager?.defaultVibrator?.vibrate(
                VibrationEffect.createWaveform(longArrayOf(0, 500, 200, 500, 200, 500), -1)
            )
        } else {
            @Suppress("DEPRECATION")
            val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            @Suppress("DEPRECATION")
            vibrator?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 500, 200, 500, 200, 500), -1))
        }
    }
}
